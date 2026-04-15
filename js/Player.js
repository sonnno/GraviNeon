import { CONFIG } from './config.js';

export default class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'dude');
        scene.add.existing(this);
        scene.physics.add.existing(this);
        
        this.setDisplaySize(32, 48); // Match the new frame size manually just in case
        
        this.currentPhase = 'SOLID';
        this.isDead = false;
        this.isDashing = false;
        this.isShielded = false;
        this.dashTimer = null;
        
        this.tint = CONFIG.COLORS.BLUE;
        
        // Prevent player from falling infinitely fast through platforms
        this.body.maxVelocity.y = 800;
        
        // Initialize deactivated gravity
        this.body.setAllowGravity(false);
        
        // Start running animation
        this.anims.play('run', true);
    }
    
    /**
     * Toggles the player's phase between SOLID and PHANTOM.
     */
    switchPhase() {
        if (this.isDead) return;
        
        this.currentPhase = (this.currentPhase === 'SOLID') ? 'PHANTOM' : 'SOLID';
        
        // Update physics and visual tint
        this.body.setGravityY(this.currentPhase === 'SOLID' ? CONFIG.GRAVITY_BASE : -CONFIG.GRAVITY_BASE);
        this.tint = (this.currentPhase === 'SOLID') ? CONFIG.COLORS.BLUE : CONFIG.COLORS.PINK;
        
        // Flip sprite completely over Y axis depending on phase
        this.setFlipY(this.currentPhase === 'PHANTOM');
        
        // Bounce tween effect
        this.scene.tweens.add({
            targets: this,
            scaleX: [1.5, 1], 
            scaleY: [0.5, 1], 
            duration: 200,    
            ease: 'Bounce.easeOut' 
        });
    }

    /**
     * Activates Invincible Dash Buff
     */
    startDash() {
        this.isDashing = true;
        
        // Override overlapping buffs
        if (this.dashTimer) {
            this.dashTimer.remove();
        }
        
        // Standard 3 second dash duration
        this.dashTimer = this.scene.time.delayedCall(3000, () => {
            this.isDashing = false;
        });
    }

    /**
     * Activates Protection Shield
     */
    startShield() {
        this.isShielded = true;
    }

    /**
     * Deactivates Shield (e.g. after hit)
     */
    breakShield() {
        this.isShielded = false;
    }

    /**
     * Halts movement and enters death state
     */
    die() {
        if (this.isDead) return;
        this.isDead = true;
        this.anims.stop();
        this.setFrame(4); // Use the static facing forward frame
        this.body.setVelocity(0, 0);
        this.body.setAllowGravity(false);
        this.tint = 0x555555; // Greyed out
        
        if (this.dashTimer) {
            this.dashTimer.remove();
            this.dashTimer = null;
        }
        this.isDashing = false;
        this.isShielded = false;
    }
}
