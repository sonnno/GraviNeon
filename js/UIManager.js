export default class UIManager {
    constructor(scene) {
        this.scene = scene;
        const width = this.scene.sys.canvas.width;
        const height = this.scene.sys.canvas.height;
        
        // Root container for HUD
        this.hudContainer = this.scene.add.container(0, 0);
        this.hudContainer.setScrollFactor(0); // Fixed relative to camera
        
        // HUD Texts
        this.scoreText = this.scene.add.text(20, 20, 'Score: 0', { fontSize: '24px', fill: '#fff', fontStyle: 'bold' });
        this.comboText = this.scene.add.text(width - 20, 20, 'Combo: 0', { fontSize: '24px', fill: '#fff', fontStyle: 'bold' }).setOrigin(1, 0);
        this.hudContainer.add([this.scoreText, this.comboText]);
        this.hudContainer.setVisible(false);
        
        // Start Screen
        this.startScreen = this.scene.add.container(0, 0);
        this.startScreen.setScrollFactor(0);
        
        let title = this.scene.add.text(width / 2, 300, 'NEON PHANTOM', { fontSize: '48px', fill: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
        let subTitle = this.scene.add.text(width / 2, 360, 'GRAVITY SHIFT', { fontSize: '24px', fill: '#00d4ff', fontStyle: 'bold' }).setOrigin(0.5);
        this.tapToStartText = this.scene.add.text(width / 2, 450, 'TAP TO START', { fontSize: '20px', fill: '#ff00ff' }).setOrigin(0.5);
        
        // Blink animation for tap to start
        this.scene.tweens.add({
            targets: this.tapToStartText,
            alpha: 0,
            duration: 800,
            yoyo: true,
            repeat: -1
        });
        this.startScreen.add([title, subTitle, this.tapToStartText]);
        
        // Game Over Screen
        this.gameOverScreen = this.scene.add.container(0, 0);
        this.gameOverScreen.setScrollFactor(0);
        
        let overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8);
        let goTitle = this.scene.add.text(width / 2, 150, 'GAME OVER', { fontSize: '56px', fill: '#ff0000', fontStyle: 'bold' }).setOrigin(0.5);
        
        this.finalScoreText = this.scene.add.text(width / 2, 230, 'Score: 0', { fontSize: '32px', fill: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
        
        let lbTitle = this.scene.add.text(width / 2, 300, '--- LEADERBOARD ---', { fontSize: '24px', fill: '#00d4ff', fontStyle: 'bold' }).setOrigin(0.5);
        
        this.gameOverScreen.add([overlay, goTitle, this.finalScoreText, lbTitle]);
        
        this.leaderboardTexts = [];
        for (let i = 0; i < 5; i++) {
            let t = this.scene.add.text(width / 2, 350 + i * 40, '', { fontSize: '20px', fill: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
            this.leaderboardTexts.push(t);
            this.gameOverScreen.add(t);
        }
        
        let tapToRestart = this.scene.add.text(width / 2, 600, 'TAP TO RESTART', { fontSize: '24px', fill: '#ff00ff' }).setOrigin(0.5);
        
        this.scene.tweens.add({
            targets: tapToRestart,
            alpha: 0.2,
            duration: 600,
            yoyo: true,
            repeat: -1
        });
        
        this.gameOverScreen.add(tapToRestart);
        this.gameOverScreen.setVisible(false);
    }
    
    showStartScreen() {
        this.startScreen.setVisible(true);
        this.hudContainer.setVisible(false);
        this.gameOverScreen.setVisible(false);
    }
    
    startGame() {
        this.startScreen.setVisible(false);
        this.hudContainer.setVisible(true);
    }
    
    updateHUD(score, combo) {
        this.scoreText.setText(`Score: ${Math.floor(score)}`);
        this.comboText.setText(`Combo: ${combo}`);
    }
    
    showGameOver(finalScore) {
        let score = Math.floor(finalScore);
        
        // Retrieve and update leaderboard
        let lb = [];
        try {
            lb = JSON.parse(localStorage.getItem('neon_phantom_leaderboard') || '[]');
            if (!Array.isArray(lb)) lb = [];
        } catch (e) {
            lb = [];
        }
        
        lb.push(score);
        lb.sort((a, b) => b - a); // Sort descending
        lb = lb.slice(0, 5); // Keep top 5
        localStorage.setItem('neon_phantom_leaderboard', JSON.stringify(lb));
        
        this.hudContainer.setVisible(false);
        this.finalScoreText.setText(`Score: ${score}`);
        
        // Update Leaderboard UI
        for (let i = 0; i < 5; i++) {
            if (i < lb.length) {
                this.leaderboardTexts[i].setText(`TOP ${i + 1} ..... ${lb[i]}`);
                // Color coding: 1st Gold, 2nd Silver, 3rd Bronze, others White
                let colorStr = i === 0 ? '#ffd700' : (i === 1 ? '#c0c0c0' : (i === 2 ? '#cd7f32' : '#ffffff'));
                this.leaderboardTexts[i].setColor(colorStr);
            } else {
                this.leaderboardTexts[i].setText('');
            }
        }
        
        this.gameOverScreen.setVisible(true);
    }
}
