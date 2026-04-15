import { CONFIG } from './config.js';
import Player from './Player.js';
import EffectManager from './EffectManager.js';
import UIManager from './UIManager.js';

export default class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        this.lastPlatformX = 0;
        this.combo = 0;
    }
    
    preload() {
        this.load.spritesheet('dude', 'assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('platform', 'assets/platform.png');
        this.load.image('bg', 'assets/bg.png');
        
        // Powerup texture (Rocket shape)
        let graphics = this.make.graphics();
        
        // Flame (Orange)
        graphics.fillStyle(0xff4500, 1);
        graphics.beginPath();
        graphics.moveTo(10, 7);
        graphics.lineTo(0, 10); // Tip
        graphics.lineTo(10, 13);
        graphics.closePath();
        graphics.fillPath();
        
        // Rocket Body (Gold)
        graphics.fillStyle(0xffd700, 1); 
        graphics.beginPath();
        graphics.moveTo(40, 10); // Nose cone tip
        graphics.lineTo(30, 4);   // Body top curve
        graphics.lineTo(20, 4);   // Body top straight
        graphics.lineTo(12, 0);   // Top fin tip
        graphics.lineTo(15, 4);   // Top fin base
        graphics.lineTo(10, 4);   // Engine base top
        graphics.lineTo(10, 16);  // Engine base bottom
        graphics.lineTo(15, 16);  // Bottom fin base
        graphics.lineTo(12, 20);  // Bottom fin tip
        graphics.lineTo(20, 16);  // Body bottom straight
        graphics.lineTo(30, 16);  // Body bottom curve
        graphics.closePath();
        graphics.fillPath();
        
        // Window (Cyan glowing)
        graphics.fillStyle(0x00ffff, 1);
        graphics.fillCircle(25, 10, 3);
        
        graphics.generateTexture('powerup', 40, 20);
        
        // Shield texture (Blue shield shape)
        graphics.clear();
        graphics.fillStyle(0x00d4ff, 1);
        graphics.beginPath();
        graphics.moveTo(5, 5);
        graphics.lineTo(25, 5);
        graphics.lineTo(25, 20);
        graphics.lineTo(15, 30);
        graphics.lineTo(5, 20);
        graphics.closePath();
        graphics.fillPath();
        
        // Shield highlight
        graphics.lineStyle(2, 0xffffff, 1);
        graphics.strokePath();
        graphics.generateTexture('powerup_shield', 30, 35);
    }
    
    create() {
        this.gameState = 'START'; // 'START', 'PLAYING', 'GAMEOVER'
        this.score = 0;
        // FIX: Reset combo and lastPlatformX to prevent state leakage from previous games
        this.combo = 0;
        this.lastPlatformX = 0;
        
        // Physics Groups
        this.solidPlatforms = this.physics.add.staticGroup();
        this.phantomPlatforms = this.physics.add.staticGroup();
        this.powerups = this.physics.add.group({ allowGravity: false, immovable: true });
        
        let startPlatform = this.solidPlatforms.create(150, 450, 'platform');
        startPlatform.setDisplaySize(800, 40);
        startPlatform.setTint(CONFIG.COLORS.BLUE);
        startPlatform.refreshBody();
        this.lastPlatformX = 150 + 400; // Track the rightmost generation coordinate
        
        // BUG: persistent combo leakage from previous games (Bug 3)
        // this.combo is NOT reset here (it lives in constructor)
        
        // Setup global animations
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
            frameRate: 10,
            repeat: -1
        });
        
        // Spawn Player
        this.player = new Player(this, 100, 350);
        
        // Modules
        this.effectManager = new EffectManager(this, this.player);
        this.uiManager = new UIManager(this);
        this.uiManager.showStartScreen();
        
        // Inputs
        this.spaceBar = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        
        this.lastInputTime = 0;

        const triggerAction = () => {
            if (this.gameState === 'START') {
                this.startGame();
            } else if (this.gameState === 'PLAYING') {
                // BUG: Double tap (within 250ms) incorrectly freezes gravity logic
                let now = this.time.now;
                if (now - this.lastInputTime < 250) {
                    this.player.body.setAllowGravity(false);
                } else {
                    this.player.body.setAllowGravity(true);
                    this.player.switchPhase();
                }
                this.lastInputTime = now;
                
                this.effectManager.playPhaseRipple(this.player.x, this.player.y, this.player.tint);
                this.combo++; // Basic increment on action
            } else if (this.gameState === 'GAMEOVER') {
                this.scene.restart();
            }
        };
        
        this.input.on('pointerdown', triggerAction);
        this.spaceBar.on('down', triggerAction);
        
        // Collisions and Overlaps
        this.physics.add.collider(this.player, this.solidPlatforms, this.onPlatformHit, this.checkSolidCollision, this);
        this.physics.add.collider(this.player, this.phantomPlatforms, this.onPlatformHit, this.checkPhantomCollision, this);
        this.physics.add.overlap(this.player, this.powerups, this.collectPowerup, null, this);
    }
    
    startGame() {
        this.gameState = 'PLAYING';
        this.uiManager.startGame();
        
        this.player.body.setAllowGravity(true);
        this.player.body.setGravityY(this.player.currentPhase === 'SOLID' ? CONFIG.GRAVITY_BASE : -CONFIG.GRAVITY_BASE);
        this.player.setVelocityX(CONFIG.SPEED);
    }
    
    generatePlatforms() {
        // Keep generating chunks of terrain until there is 800px ahead mapped out
        while (this.lastPlatformX < this.player.x + 800) {
            let gapX = Phaser.Math.Between(100, 300); // Distance to next jump
            this.lastPlatformX += gapX;
            
            let y = Phaser.Math.Between(200, 600); // Random elevation
            let platformWidth = Phaser.Math.Between(150, 400); // Varying sizes
            
            // Random assignment solid vs phantom
            if (Math.random() > 0.5) {
                let plat = this.solidPlatforms.create(this.lastPlatformX + (platformWidth/2), y, 'platform');
                plat.setDisplaySize(platformWidth, 20);
                plat.setTint(CONFIG.COLORS.BLUE);
                plat.refreshBody();
            } else {
                let plat = this.phantomPlatforms.create(this.lastPlatformX + (platformWidth/2), y, 'platform');
                plat.setDisplaySize(platformWidth, 20);
                plat.setTint(CONFIG.COLORS.PINK);
                plat.refreshBody();
            }
            
            // 15% 几率刷出道具
            let rand = Math.random();
            if (rand < 0.15) {
                let itemType = Math.random() > 0.3 ? 'powerup' : 'powerup_shield';
                let yOffset = Math.random() > 0.5 ? 50 : -50; 
                let pu = this.powerups.create(this.lastPlatformX + (platformWidth/2), y + yOffset, itemType);
                
                this.tweens.add({
                    targets: pu,
                    y: pu.y - 15,
                    duration: 1000,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut'
                });
            }
        }
        
        // Cull expired chunks off screen
        const leftBoundary = this.player.x - 400;
        this.solidPlatforms.getChildren().forEach(p => {
            if (p.x < leftBoundary) p.destroy();
        });
        this.phantomPlatforms.getChildren().forEach(p => {
            if (p.x < leftBoundary) p.destroy();
        });
        this.powerups.getChildren().forEach(p => {
            if (p.x < leftBoundary) p.destroy();
        });
    }
    
    checkSolidCollision(player, platform) { return player.currentPhase === 'SOLID'; }
    checkPhantomCollision(player, platform) { return player.currentPhase === 'PHANTOM'; }
    
    collectPowerup(player, powerup) {
        const type = powerup.texture.key;
        powerup.destroy(); 
        
        if (type === 'powerup') {
            player.startDash();
            this.effectManager.playPhaseRipple(player.x, player.y, 0xffd700);
            
            // Cinematic zoom punch
            this.cameras.main.zoomTo(1.2, 100, 'Sine.easeOut', true, (cam, progress) => {
                if (progress === 1) {
                    this.cameras.main.zoomTo(1.0, 500, 'Sine.easeInOut');
                }
            });
        } else if (type === 'powerup_shield') {
            player.startShield();
            this.effectManager.playPhaseRipple(player.x, player.y, 0x00d4ff);
        }
    }
    
    onPlatformHit(player, platform) {
        // Check for sideways crushing/collision vs wall logic -> Immediate Death OR Smash
        if (player.body.touching.right || player.body.blocked.right) {
            if (player.isDashing) {
                platform.destroy();
                this.effectManager.playPhaseRipple(player.x, player.y, 0xffd700);
                this.cameras.main.shake(100, 0.02);
            } else if (player.isShielded) {
                platform.destroy();
                player.breakShield(); // Shield breaks after saving player
                this.effectManager.playPhaseRipple(player.x, player.y, 0x00d4ff);
                this.cameras.main.shake(100, 0.02);
            } else {
                // BUG: Sideways collision death is disabled, player just stops
                // this.gameOver();
            }
            return;
        }
        
        if (Math.abs(player.body.velocity.y) > 200 || Math.abs(player.body.velocity.x) < CONFIG.SPEED) {
            let yOffset = player.currentPhase === 'SOLID' ? 16 : -16;
            this.effectManager.emitJumpParticles(player.x, player.y + yOffset, player.tint);
        }
    }
    
    gameOver() {
        if (this.gameState === 'GAMEOVER') return;
        this.gameState = 'GAMEOVER';
        
        this.player.die();
        this.cameras.main.shake(400, 0.03); // More aggressive glitch hit
        this.uiManager.showGameOver(this.score);
    }
    
    update(time, delta) {
        this.effectManager.update(time, delta);
        
        if (this.gameState !== 'PLAYING') return;
        
        // Dynamically increase running speed based on survival duration slightly
        let currentSpeed = CONFIG.SPEED + (this.score * 1.5); 
        
        // Apply Dash multiplier if active
        if (this.player.isDashing) {
            currentSpeed *= 3; // 3x speed boost
        }
        
        this.player.setVelocityX(currentSpeed);
        
        // Fix camera locally centered on player horizontally
        this.cameras.main.scrollX = this.player.x - 150;
        
        // Progressive score calculation
        this.score += delta * 0.01;
        this.uiManager.updateHUD(this.score, this.combo);
        
        this.generatePlatforms();
        
        // BUG: Out of Bounds death logic is disabled. Player can fall forever.
        /*
        if (this.player.y < -50 || this.player.y > 850) {
            this.gameOver();
        }
        */
    }
}
