window.addEventListener('load', function(){
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 800;
    canvas.height = 600;

    class InputHandler { /* ... code unchanged ... */ 
        constructor(game) {
            this.game = game;
            this.keys = [];
            window.addEventListener('keydown', e => {
                if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') && this.keys.indexOf(e.key) === -1) {
                    this.keys.push(e.key);
                }
            });
            window.addEventListener('keyup', e => {
                if (this.keys.indexOf(e.key) > -1) {
                    this.keys.splice(this.keys.indexOf(e.key), 1);
                }
            });
        }
    }

    class Projectile { /* ... code unchanged ... */ 
        constructor(game, x, y) {
            this.game = game;
            this.x = x;
            this.y = y;
            this.width = 4;
            this.height = 12;
            this.speed = 10;
            this.markedForDeletion = false;
        }
        update() { this.y -= this.speed; if (this.y < 0) this.markedForDeletion = true; }
        draw(context) { context.fillStyle = 'yellow'; context.fillRect(this.x, this.y, this.width, this.height); }
    }

    // --- Enemy Classes ---
    class Enemy {
        constructor(game) {
            this.game = game;
            this.x = Math.random() * (this.game.width * 0.9);
            this.speedY = Math.random() * 2 + 1;
            this.markedForDeletion = false;
        }
        update() {
            this.y += this.speedY;
            if (this.y > this.game.height) this.markedForDeletion = true;
        }
        draw(context) {
            context.fillStyle = this.color;
            context.fillRect(this.x, this.y, this.width, this.height);
            if(this.lives > 1){
                context.fillStyle = 'white';
                context.font = '15px Helvetica';
                context.fillText(this.lives, this.x + this.width / 2 - 5, this.y + this.height / 2 + 5);
            }
        }
    }

    class Grunt extends Enemy {
        constructor(game) {
            super(game);
            this.width = 40;
            this.height = 40;
            this.y = -this.height;
            this.lives = 1;
            this.score = this.lives;
            this.color = 'red';
        }
    }

    class Tracker extends Enemy {
        constructor(game) {
            super(game);
            this.width = 30;
            this.height = 30;
            this.y = -this.height;
            this.lives = 2;
            this.score = this.lives;
            this.color = '#ff9900'; // Orange
        }
        update(){
            super.update();
            if(this.x < this.game.player.x) this.x += 0.3;
            else this.x -= 0.3;
        }
    }

    class Tank extends Enemy {
        constructor(game) {
            super(game);
            this.width = 60;
            this.height = 60;
            this.y = -this.height;
            this.lives = 3;
            this.score = this.lives;
            this.color = 'purple';
            this.speedY = 1;
        }
    }

    class Player { /* ... code unchanged ... */ 
        constructor(game) {
            this.game = game;
            this.width = 50;
            this.height = 50;
            this.x = this.game.width / 2 - this.width / 2;
            this.y = this.game.height - this.height - 10;
            this.speed = 0;
            this.maxSpeed = 8;
            this.shootTimer = 0;
            this.shootInterval = 250;
        }
        update(deltaTime) {
            if (this.game.input.keys.indexOf('ArrowRight') > -1) this.speed = this.maxSpeed;
            else if (this.game.input.keys.indexOf('ArrowLeft') > -1) this.speed = -this.maxSpeed;
            else this.speed = 0;
            this.x += this.speed;
            if (this.x < 0) this.x = 0;
            if (this.x > this.game.width - this.width) this.x = this.game.width - this.width;
            if (this.game.input.keys.indexOf(' ') > -1 && this.shootTimer > this.shootInterval) {
                this.shoot();
                this.shootTimer = 0;
            }
            if (this.shootTimer <= this.shootInterval) this.shootTimer += deltaTime;
        }
        draw(context) { context.fillStyle = 'white'; context.fillRect(this.x, this.y, this.width, this.height); }
        shoot() { this.game.projectiles.push(new Projectile(this.game, this.x + this.width / 2 - 2, this.y)); }
    }

    class UI { /* ... code unchanged ... */ 
        constructor(game) {
            this.game = game;
            this.fontSize = 25;
            this.fontFamily = 'Helvetica';
            this.color = 'white';
        }
        draw(context) {
            context.save();
            context.fillStyle = this.color;
            context.font = this.fontSize + 'px ' + this.fontFamily;
            context.fillText('Score: ' + this.game.score, 20, 40);
            if (this.game.gameOver) {
                context.textAlign = 'center';
                context.font = '50px ' + this.fontFamily;
                context.fillText('GAME OVER', this.game.width / 2, this.game.height / 2);
            }
            context.restore();
        }
    }

    class Game {
        constructor(width, height) {
            this.width = width;
            this.height = height;
            this.input = new InputHandler(this);
            this.player = new Player(this);
            this.ui = new UI(this);
            this.projectiles = [];
            this.enemies = [];
            this.enemyTimer = 0;
            this.enemyInterval = 1000;
            this.score = 0;
            this.gameOver = false;
        }

        update(deltaTime) {
            if (!this.gameOver) {
                this.player.update(deltaTime);
                if (this.enemyTimer > this.enemyInterval) {
                    this.addEnemy();
                    this.enemyTimer = 0;
                } else { this.enemyTimer += deltaTime; }
                this.projectiles.forEach(p => p.update());
                this.projectiles = this.projectiles.filter(p => !p.markedForDeletion);
                this.enemies.forEach(enemy => enemy.update());
                this.enemies = this.enemies.filter(enemy => !enemy.markedForDeletion);
                this.checkCollisions();
            }
        }

        draw(context) {
            this.player.draw(context);
            this.projectiles.forEach(p => p.draw(context));
            this.enemies.forEach(enemy => enemy.draw(context));
            this.ui.draw(context);
        }

        addEnemy(){
            const rand = Math.random();
            if(rand < 0.6) this.enemies.push(new Grunt(this));
            else if (rand < 0.9) this.enemies.push(new Tracker(this));
            else this.enemies.push(new Tank(this));
        }

        checkCollisions() {
            this.enemies.forEach(enemy => {
                this.projectiles.forEach(projectile => {
                    if (this.isColliding(enemy, projectile)) {
                        projectile.markedForDeletion = true;
                        enemy.lives--;
                        if(enemy.lives <= 0){
                            enemy.markedForDeletion = true;
                            if (!this.gameOver) this.score += enemy.score;
                        }
                    }
                });
                if (this.isColliding(enemy, this.player)) {
                    this.gameOver = true;
                }
            });
        }

        isColliding(rect1, rect2){
            return rect1.x < rect2.x + rect2.width &&
                   rect1.x + rect1.width > rect2.x &&
                   rect1.y < rect2.y + rect2.height &&
                   rect1.y + rect1.height > rect2.y;
        }
    }

    const game = new Game(canvas.width, canvas.height);
    let lastTime = 0;

    function gameLoop(timestamp) {
        const deltaTime = timestamp - lastTime;
        lastTime = timestamp;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        game.update(deltaTime);
        game.draw(ctx);
        requestAnimationFrame(gameLoop);
    }

    gameLoop(0);
});
