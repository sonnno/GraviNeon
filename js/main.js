import GameScene from './GameScene.js';

// Phaser game configuration
const config = {
    // Use WebGL if available, fallback to Canvas
    type: Phaser.AUTO,
    
    // Canvas dimensions: 600x800 (portrait orientation)
    width: 600,
    height: 800,
    
    // Dark deep void background color
    backgroundColor: '#0d0221',
    
    // Parent element or container
    parent: document.body,
    
    // Physics engine configuration
    physics: {
        default: 'arcade', // Enable Arcade Physics
        arcade: {
            debug: false // Set to true to view collision boxes
        }
    },
    
    // Register the scenes
    scene: [GameScene]
};

// Initialize the Phaser Game instance
const game = new Phaser.Game(config);
