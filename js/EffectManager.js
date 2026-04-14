import { CONFIG } from './config.js';

export default class EffectManager {
    constructor(scene, player) {
        this.scene = scene;
        this.player = player;
        
        this.starDirectionY = 1;
        this.createStarfield();
        
        // Setup motion blur trail
        this.trailPositions = [];
        this.trailSprites = [];
        for (let i = 0; i < 5; i++) {
            let sprite = this.scene.add.sprite(0, 0, 'dude');
            sprite.setAlpha(0.8 - (i * 0.15));
            sprite.setBlendMode(Phaser.BlendModes.ADD); // Neon glow effect
            sprite.setVisible(false);
            this.trailSprites.push(sprite);
        }
        
        // Shield visual effect
        this.shieldSprite = this.scene.add.sprite(0, 0, 'powerup_shield');
        this.shieldSprite.setScale(1.5).setAlpha(0.6).setBlendMode(Phaser.BlendModes.ADD);
        this.shieldSprite.setVisible(false);
    }
    
    /**
     * Replaces the starfield with a tileSprite background using the AI generated image.
     */
    createStarfield() {
        const width = this.scene.sys.canvas.width;
        const height = this.scene.sys.canvas.height;
        // TileSprite allows for infinite scrolling visually
        this.bg = this.scene.add.tileSprite(width / 2, height / 2, width, height, 'bg');
        // Setting display size to cover the entire screen depending on aspect ratio if needed,
        // but since width, height are set above, it acts as a full screen viewport.
        this.bg.setScrollFactor(0); // Lock onto camera view
        this.bg.setAlpha(0.7);
    }

    /**
     * Emits jump particles using player texture.
     */
    emitJumpParticles(x, y, color) {
        let directionMultiplier = this.player.currentPhase === 'SOLID' ? -1 : 1;
        const emitter = this.scene.add.particles(x, y, 'dude', {
            frame: this.player.frame.name, // match current running frame logically
            tint: color,
            speed: { min: 50, max: 150 },
            angle: { min: (directionMultiplier === -1 ? 240 : 60), max: (directionMultiplier === -1 ? 300 : 120) },
            scale: { start: 0.5, end: 0 },
            lifespan: 400,
            duration: 100,
            blendMode: 'ADD'
        });
        
        // if player is flipped, particles flip doesn't easily translate automatically but we can let it be abstract
        this.scene.time.delayedCall(500, () => emitter.destroy());
    }
    
    /**
     * Plays a ripple effect radiating outward from the player's position.
     */
    playPhaseRipple(x, y, color) {
        let ripple = this.scene.add.circle(x, y, 10, color);
        ripple.setStrokeStyle(4, color);
        ripple.isFilled = false;
        
        this.scene.tweens.add({
            targets: ripple,
            radius: 120,
            alpha: 0,
            duration: 400,
            onComplete: () => ripple.destroy()
        });
    }

    /**
     * Updates tileSprite position for scrolling parallax
     */
    updateBackground(delta) {
        let targetDir = this.player.currentPhase === 'SOLID' ? 1 : -1;
        this.starDirectionY += (targetDir - this.starDirectionY) * 0.05; 
        
        // Move horizontal texture to simulate player running right (parallax factor 0.3)
        let playerSpeed = this.player.body ? this.player.body.velocity.x : 0;
        this.bg.tilePositionX += (playerSpeed * delta) / 1000 * 0.3;
        
        // Move vertical texture to simulate gravity depth
        this.bg.tilePositionY += 40 * this.starDirectionY * (delta / 1000);
    }
    
    /**
     * Records player position array and maps trail sprites.
     */
    updateTrail() {
        if (this.player.isDead) {
            this.trailSprites.forEach(s => s.setVisible(false));
            return;
        }
        
        let currentTint = this.player.isDashing ? 0xffd700 : this.player.tint;
        
        this.trailPositions.unshift({ 
            x: this.player.x, 
            y: this.player.y, 
            tint: currentTint,
            frame: this.player.frame.name,
            flipY: this.player.flipY
        });
        
        if (this.trailPositions.length > 5) this.trailPositions.pop();
        
        for (let i = 0; i < 5; i++) {
            if (this.trailPositions[i]) {
                const data = this.trailPositions[i];
                this.trailSprites[i].setPosition(data.x, data.y);
                this.trailSprites[i].setTint(data.tint);
                this.trailSprites[i].setFrame(data.frame);
                this.trailSprites[i].setFlipY(data.flipY);
                this.trailSprites[i].setVisible(true);
            } else {
                this.trailSprites[i].setVisible(false);
            }
        }
    }
    
    update(time, delta) {
        this.updateBackground(delta);
        this.updateTrail();
        
        // Update Shield Visual
        if (this.player.isShielded && !this.player.isDead) {
            this.shieldSprite.setPosition(this.player.x, this.player.y);
            this.shieldSprite.setVisible(true);
            this.shieldSprite.angle += 2; // slow rotation
        } else {
            this.shieldSprite.setVisible(false);
        }
    }
}
