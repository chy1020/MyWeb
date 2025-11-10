// 全局配置
const Config = {
    WIDTH: 360,
    HEIGHT: 750,
    GAME_AREA_HEIGHT: 750 * 3 / 5, // 450px，与原Python一致
    BTN_AREA_HEIGHT: 750 * 2 / 5,
    GRID_SIZE: 15,
    GRID_WIDTH: 360 / 15,
    GRID_HEIGHT: (750 * 3 / 5) / 15,
    COLORS: {
        BLACK: "black",
        WHITE: "white",
        RED: "red",
        GREEN: "#FF69B4",
        GOLD: "gold",
        ORANGE: "orange",
        YELLOW: "yellow",
        BTN_DEFAULT: "#333366",
        BTN_PRESSED: "#666699",
    },
    DIRECTIONS: {
        UP: [0, -1],
        DOWN: [0, 1],
        LEFT: [-1, 0],
        RIGHT: [1, 0],
    },
    INIT_DELAY: 150,
    ACCELERATION_DELAY: 50,
    MIN_DELAY: 50,
    SCORE_STEP: 10,
    ENCOURAGEMENT_STEP: 50,
    BTN_SIZE: 60 // 与按键尺寸一致
};

class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = Config.WIDTH;
        this.canvas.height = Config.HEIGHT;
        this.initGameState();
        this.loadResources();
        this.bindEvents();
        this.showStartScreen();
    }

    initGameState() {
        this.snake = [[Config.GRID_WIDTH / 2 | 0, Config.GRID_HEIGHT / 2 | 0]];
        this.direction = Config.DIRECTIONS.RIGHT;
        this.nextDirection = Config.DIRECTIONS.RIGHT;
        this.food = null;
        this.score = 0;
        this.delay = Config.INIT_DELAY;
        this.isRunning = false;
        this.isAccelerating = false;
        this.isPaused = false;
        this.encouragements = [
            "太棒了！继续加油！", "你真厉害！", "干得漂亮！","太牛了！","完美操作！","继续保持！",
            "简直是贪吃蛇大师！", "你是真正的贪吃蛇王者！", "你是懂贪吃蛇的！",
            "彩蛋:陈浩阳超帅的!","彩蛋:李昕岑洋超棒的!","彩蛋:李昕岑洋超棒的!",
            "GOOD!","very good!","keep going!","nice!","very very very very good!",
            "すごい","続ける","頑張って"
        ];
        this.lastEncouragementScore = 0;
        this.currentEncouragement = "";
        this.encouragementTimer = null;
        this.highScore = this.loadHighScore();
        this.resources = {
            images: {
                background: new Image(),
                snakeHead: new Image(),
                snakeBody: new Image(),
                food: new Image(),
                upBtn: new Image(),
                downBtn: new Image(),
                leftBtn: new Image(),
                rightBtn: new Image(),
                speedBtn: new Image()
            },
            sounds: {
                eat: new Audio('assets/吃到金币类.wav'),
                collision: new Audio('assets/失败.wav'),
                bgm: new Audio('assets/游戏音乐.wav')
            }
        };
        this.gameLoopId = null;
    }

    loadResources() {
        const imagePaths = {
            background: 'assets/图片.png',
            snakeHead: 'assets/蛇头.png',
            snakeBody: 'assets/蛇身.png',
            food: 'assets/食物.png',
            upBtn: 'assets/上键.png',
            downBtn: 'assets/下键.png',
            leftBtn: 'assets/左键.png',
            rightBtn: 'assets/右键.png',
            speedBtn: 'assets/加速键.png'
        };

        Object.keys(imagePaths).forEach(key => {
            this.resources.images[key].src = imagePaths[key];
            this.resources.images[key].onerror = () => {
                console.warn(`资源加载失败: ${imagePaths[key]}`);
                this.resources.images[key].error = true;
            };
        });

        this.resources.sounds.eat.volume = 0.5;
        this.resources.sounds.collision.volume = 0.5;
        this.resources.sounds.bgm.volume = 0.2;
        this.resources.sounds.bgm.loop = true;
    }

    bindEvents() {
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        const buttons = document.querySelectorAll('.game-btn');
        buttons.forEach(btn => {
            btn.addEventListener('mousedown', () => this.handleButtonPress(btn.dataset.action));
            btn.addEventListener('mouseup', () => this.handleButtonRelease(btn.dataset.action));
            btn.addEventListener('mouseleave', () => this.handleButtonRelease(btn.dataset.action));
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.handleButtonPress(btn.dataset.action);
            });
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.handleButtonRelease(btn.dataset.action);
            });
            btn.addEventListener('touchcancel', (e) => {
                e.preventDefault();
                this.handleButtonRelease(btn.dataset.action);
            });
        });
        this.canvas.addEventListener('click', () => {
            if (!this.isRunning) this.startGame();
        });
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (!this.isRunning) this.startGame();
        });
    }

    handleKeyDown(e) {
        if (!this.isRunning) {
            if (e.code === 'Space') this.startGame();
            return;
        }
        if (e.code === 'Space') {
            this.isPaused = !this.isPaused;
            return;
        }
        if (this.isPaused) return;
        switch(e.code) {
            case 'ArrowUp':
                if (this.direction !== Config.DIRECTIONS.DOWN) this.nextDirection = Config.DIRECTIONS.UP;
                break;
            case 'ArrowDown':
                if (this.direction !== Config.DIRECTIONS.UP) this.nextDirection = Config.DIRECTIONS.DOWN;
                break;
            case 'ArrowLeft':
                if (this.direction !== Config.DIRECTIONS.RIGHT) this.nextDirection = Config.DIRECTIONS.LEFT;
                break;
            case 'ArrowRight':
                if (this.direction !== Config.DIRECTIONS.LEFT) this.nextDirection = Config.DIRECTIONS.RIGHT;
                break;
        }
    }

    handleButtonPress(action) {
        if (!this.isRunning) {
            this.startGame();
            return;
        }
        if (this.isPaused) return;
        switch(action) {
            case 'up':
                if (this.direction !== Config.DIRECTIONS.DOWN) this.nextDirection = Config.DIRECTIONS.UP;
                break;
            case 'down':
                if (this.direction !== Config.DIRECTIONS.UP) this.nextDirection = Config.DIRECTIONS.DOWN;
                break;
            case 'left':
                if (this.direction !== Config.DIRECTIONS.RIGHT) this.nextDirection = Config.DIRECTIONS.LEFT;
                break;
            case 'right':
                if (this.direction !== Config.DIRECTIONS.LEFT) this.nextDirection = Config.DIRECTIONS.RIGHT;
                break;
            case 'speed':
                this.isAccelerating = true;
                break;
        }
    }

    handleButtonRelease(action) {
        if (action === 'speed') this.isAccelerating = false;
    }

    createFood() {
        if (!this.snake.length) {
            return [Math.floor(Math.random() * Config.GRID_WIDTH), Math.floor(Math.random() * Config.GRID_HEIGHT)];
        }
        for (let i = 0; i < 100; i++) {
            const foodPos = [Math.floor(Math.random() * Config.GRID_WIDTH), Math.floor(Math.random() * Config.GRID_HEIGHT)];
            const isOverlap = this.snake.some(seg => seg[0] === foodPos[0] && seg[1] === foodPos[1]);
            if (!isOverlap) return foodPos;
        }
        const [headX, headY] = this.snake[0];
        return [(headX + 5) % Config.GRID_WIDTH, (headY + 5) % Config.GRID_HEIGHT];
    }

    showEncouragement() {
        this.clearEncouragement();
        this.currentEncouragement = this.encouragements[Math.floor(Math.random() * this.encouragements.length)];
        this.encouragementTimer = setTimeout(() => this.currentEncouragement = "", 3000);
    }

    clearEncouragement() {
        if (this.encouragementTimer) {
            clearTimeout(this.encouragementTimer);
            this.encouragementTimer = null;
        }
        this.currentEncouragement = "";
    }

    loadHighScore() {
        const score = localStorage.getItem('snakeHighScore');
        return score ? parseInt(score) : 0;
    }

    saveHighScore() {
        localStorage.setItem('snakeHighScore', this.highScore);
    }

    drawBackground() {//背景大小
        this.ctx.fillStyle = Config.COLORS.BLACK;
        this.ctx.fillRect(0, 0, Config.WIDTH, Config.GAME_AREA_HEIGHT);
        const bgImg = this.resources.images.background;
        if (bgImg.complete && !bgImg.error) {
            const scaleX = (Config.WIDTH / bgImg.width) *2;
            const scaleY = (Config.GAME_AREA_HEIGHT / bgImg.height)*2;
            const scale = Math.min(scaleX, scaleY);
            const x = (Config.WIDTH - bgImg.width * scale) / 2;
            const y = (Config.GAME_AREA_HEIGHT - bgImg.height * scale) / 2;
            this.ctx.drawImage(bgImg, x, y, bgImg.width * scale, bgImg.height * scale);
        }
    }

    drawScore() {
        this.ctx.fillStyle = Config.COLORS.WHITE;
        this.ctx.font = '16px SimHei, sans-serif';
        this.ctx.fillText(`分数: ${this.score}`, 20, 25);
        this.ctx.fillStyle = Config.COLORS.GOLD;
        this.ctx.fillText(`最高分: ${this.highScore}`, Config.WIDTH - 120, 25);
        if (this.isAccelerating) {
            this.ctx.fillStyle = Config.COLORS.ORANGE;
            this.ctx.font = '14px SimHei, sans-serif';
            this.ctx.fillText('【加速中】', Config.WIDTH / 2 - 30, 25);
        }
        if (this.currentEncouragement) {
            this.ctx.fillStyle = Config.COLORS.YELLOW;
            this.ctx.font = '14px SimHei, sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(this.currentEncouragement, Config.WIDTH / 2, 50);
            this.ctx.textAlign = 'left';
        }
    }

    drawSnake() {
        this.snake.forEach(([x, y], index) => {
            const x1 = x * Config.GRID_SIZE;
            const y1 = y * Config.GRID_SIZE;
            const centerX = x1 + Config.GRID_SIZE / 2.5;
            const centerY = y1 + Config.GRID_SIZE / 2.5;
            const pinkValue = Math.max(100, 255 - index * 12);
            const gradientColor = `rgb(255, ${pinkValue}, 200)`;

            if (index === 0) {
                const headImg = this.resources.images.snakeHead;
                if (headImg.complete && !headImg.error) {
                    this.ctx.drawImage(headImg, x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                } else {
                    this.ctx.fillStyle = Config.COLORS.GREEN;
                    this.ctx.strokeStyle = Config.COLORS.WHITE;
                    this.ctx.lineWidth = 2;
                    this.ctx.fillRect(x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                    this.ctx.strokeRect(x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                }
                this.ctx.fillStyle = Config.COLORS.BLACK;
                this.ctx.font = '10px SimHei, sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('李', centerX, centerY);
            } else if (index <= 3) {
                const textMap = ['', '昕', '岑', '洋'];
                const bodyImg = this.resources.images.snakeBody;
                if (bodyImg.complete && !bodyImg.error) {
                    this.ctx.drawImage(bodyImg, x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                } else {
                    this.ctx.fillStyle = gradientColor;
                    this.ctx.strokeStyle = Config.COLORS.BLACK;
                    this.ctx.fillRect(x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                    this.ctx.strokeRect(x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                }
                this.ctx.fillStyle = Config.COLORS.BLACK;
                this.ctx.font = '10px SimHei, sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText(textMap[index], centerX, centerY);
            } else {
                const bodyImg = this.resources.images.snakeBody;
                if (bodyImg.complete && !bodyImg.error) {
                    this.ctx.drawImage(bodyImg, x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                } else {
                    this.ctx.fillStyle = gradientColor;
                    this.ctx.strokeStyle = Config.COLORS.BLACK;
                    this.ctx.fillRect(x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                    this.ctx.strokeRect(x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
                }
            }
            this.ctx.textAlign = 'left';
            this.ctx.textBaseline = 'alphabetic';
        });
    }

    drawFood() {
        if (!this.food) return;
        const [x, y] = this.food;
        const x1 = x * Config.GRID_SIZE;
        const y1 = y * Config.GRID_SIZE;
        const centerX = x1 + Config.GRID_SIZE / 2;
        const centerY = y1 + Config.GRID_SIZE / 2;
        const foodImg = this.resources.images.food;
        if (foodImg.complete && !foodImg.error) {
            this.ctx.drawImage(foodImg, x1, y1, Config.GRID_SIZE, Config.GRID_SIZE);
        } else {
            this.ctx.fillStyle = Config.COLORS.RED;
            this.ctx.strokeStyle = Config.COLORS.WHITE;
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY, Config.GRID_SIZE / 2, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();
        }
    }

    // 核心修正：按键图片与DOM按键精准对齐
    drawButtons() {
    // 图标坐标与CSS按键位置完全对应（确保对齐）
    const buttons = [
        {
            name: 'up',
            x: 145, // 与CSS left一致
            y: 30 + Config.GAME_AREA_HEIGHT, // 与CSS top一致（+游戏区高度）
            width: 70,
            height: 70
        },
        {
            name: 'down',
            x: 145,
            y: 130 + Config.GAME_AREA_HEIGHT, // 与CSS top一致
            width: 70,
            height: 70
        },
        {
            name: 'left',
            x: 95, // 与CSS left一致
            y: 80 + Config.GAME_AREA_HEIGHT,
            width: 70,
            height: 70
        },
        {
            name: 'right',
            x: 195, // 与CSS left一致
            y: 80 + Config.GAME_AREA_HEIGHT,
            width: 70,
            height: 70
        },
        {
            name: 'speed',
            x: 20,
            y: -30 + Config.GAME_AREA_HEIGHT, // 加速键下移后的坐标（与CSS一致）
            width: 80,
            height: 60
        }
    ];

    buttons.forEach(btn => {
        const img = this.resources.images[`${btn.name}Btn`];
        if (img.complete && !img.error) {
            this.ctx.drawImage(
                img,
                btn.x, // 图标左上角x = 按键left
                btn.y, // 图标左上角y = 按键top
                btn.width,
                btn.height
            );
        } else {
            // 兜底显示（调试用）
            this.ctx.fillStyle = btn.name === 'speed' ? '#ff7f00' : '#333366';
            this.ctx.fillRect(btn.x, btn.y, btn.width, btn.height);
            this.ctx.fillStyle = 'white';
            this.ctx.font = '14px SimHei';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(
                btn.name === 'up' ? '↑' : 
                btn.name === 'down' ? '↓' : 
                btn.name === 'left' ? '←' : 
                btn.name === 'right' ? '→' : '加速',
                btn.x + btn.width/2,
                btn.y + btn.height/2
            );
        }
    });
}
    startGame() {
        if (this.isRunning) return;
        this.snake = [[Config.GRID_WIDTH / 2 | 0, Config.GRID_HEIGHT / 2 | 0]];
        this.direction = Config.DIRECTIONS.RIGHT;
        this.nextDirection = Config.DIRECTIONS.RIGHT;
        this.food = this.createFood();
        this.score = 0;
        this.isRunning = true;
        this.isPaused = false;
        this.isAccelerating = false;
        this.lastEncouragementScore = 0;
        this.clearEncouragement();
        try {
            this.resources.sounds.bgm.currentTime = 0;
            this.resources.sounds.bgm.play().catch(e => console.warn('背景音乐需交互播放'));
        } catch (e) {
            console.warn('播放背景音乐失败:', e);
        }
        this.gameLoop();
    }

    gameLoop() {
        if (!this.isRunning) return;
        if (this.isPaused) {
            this.ctx.fillStyle = Config.COLORS.ORANGE;
            this.ctx.font = '24px SimHei, sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('暂停中', Config.WIDTH / 2, Config.GAME_AREA_HEIGHT / 2);
            this.ctx.textAlign = 'left';
            this.gameLoopId = setTimeout(() => this.gameLoop(), this.delay);
            return;
        }
        this.direction = this.nextDirection;
        const [headX, headY] = this.snake[0];
        const [dx, dy] = this.direction;
        const newHead = [(headX + dx + Config.GRID_WIDTH) % Config.GRID_WIDTH, (headY + dy + Config.GRID_HEIGHT) % Config.GRID_HEIGHT];
        if (this.snake.slice(1).some(seg => seg[0] === newHead[0] && seg[1] === newHead[1])) {
            this.gameOver();
            return;
        }
        this.snake.unshift(newHead);
        if (newHead[0] === this.food[0] && newHead[1] === this.food[1]) {
            this.score += Config.SCORE_STEP;
            this.food = this.createFood();
            if (this.score % Config.ENCOURAGEMENT_STEP === 0 && this.delay > Config.MIN_DELAY) this.delay -= 10;
            if (this.score % Config.ENCOURAGEMENT_STEP === 0 && this.score > this.lastEncouragementScore) {
                this.showEncouragement();
                this.lastEncouragementScore = this.score;
            }
            try {
                this.resources.sounds.eat.currentTime = 0;
                this.resources.sounds.eat.play().catch(e => {});
            } catch (e) {}
        } else {
            this.snake.pop();
        }
        this.ctx.clearRect(0, 0, Config.WIDTH, Config.HEIGHT);
        this.drawBackground();
        this.drawScore();
        this.drawSnake();
        this.drawFood();
        this.drawButtons(); // 绘制按键图片
        const currentDelay = this.isAccelerating ? Config.ACCELERATION_DELAY : this.delay;
        this.gameLoopId = setTimeout(() => this.gameLoop(), currentDelay);
    }

    gameOver() {
        this.isRunning = false;
        clearTimeout(this.gameLoopId);
        this.resources.sounds.bgm.pause();
        try {
            this.resources.sounds.collision.currentTime = 0;
            this.resources.sounds.collision.play().catch(e => {});
        } catch (e) {}
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
        }
        this.clearEncouragement();
        this.ctx.clearRect(0, 0, Config.WIDTH, Config.HEIGHT);
        this.drawBackground();
        this.ctx.fillStyle = Config.COLORS.RED;
        this.ctx.font = '24px SimHei, sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('游戏结束', Config.WIDTH / 2, Config.GAME_AREA_HEIGHT / 2 - 40);
        this.ctx.fillStyle = Config.COLORS.WHITE;
        this.ctx.font = '18px SimHei, sans-serif';
        this.ctx.fillText(`最终分数: ${this.score}`, Config.WIDTH / 2, Config.GAME_AREA_HEIGHT / 2);
        this.ctx.fillStyle = Config.COLORS.GOLD;
        this.ctx.font = '16px SimHei, sans-serif';
        this.ctx.fillText(`最高分: ${this.highScore}`, Config.WIDTH / 2, Config.GAME_AREA_HEIGHT / 2 + 30);
        this.ctx.fillStyle = Config.COLORS.WHITE;
        this.ctx.font = '14px SimHei, sans-serif';
        this.ctx.fillText('点击屏幕重新开始', Config.WIDTH / 2, Config.GAME_AREA_HEIGHT / 2 + 60);
        this.drawButtons();
        this.ctx.textAlign = 'left';
    }

    showStartScreen() {
        this.ctx.clearRect(0, 0, Config.WIDTH, Config.HEIGHT);
        this.drawBackground();
        this.ctx.fillStyle = Config.COLORS.GREEN;
        this.ctx.font = '30px SimHei, sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('贪吃蛇游戏', Config.WIDTH / 2, Config.GAME_AREA_HEIGHT / 2 - 80);
        this.ctx.fillStyle = Config.COLORS.WHITE;
        this.ctx.font = '18px SimHei, sans-serif';
        this.ctx.fillText('点击屏幕开始游戏', Config.WIDTH / 2, Config.GAME_AREA_HEIGHT / 2);
        this.ctx.fillStyle = Config.COLORS.GOLD;
        this.ctx.font = '16px SimHei, sans-serif';
        this.ctx.fillText(`历史最高分: ${this.highScore}`, Config.WIDTH / 2, Config.GAME_AREA_HEIGHT - 60);
        this.drawButtons();
        this.ctx.textAlign = 'left';
    }
}

window.addEventListener('load', () => {
    console.log('贪吃蛇游戏(李昕岑洋定制版)初始化完成');
    const game = new SnakeGame();
});