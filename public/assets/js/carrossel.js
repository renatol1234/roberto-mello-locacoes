class Carrossel {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.currentIndex = 0;
        this.images = [];
        this.interval = null;
        this.autoPlaySpeed = 5000; // 5 segundos
    }

    init(images) {
        if (!this.container || !images || images.length === 0) return;
        
        this.images = images;
        this.render();
        this.startAutoPlay();
        this.addEventListeners();
    }

    render() {
        this.container.innerHTML = '';
        
        // Container principal
        const carrossel = document.createElement('div');
        carrossel.className = 'carrossel';
        
        // Container das imagens
        const slidesContainer = document.createElement('div');
        slidesContainer.className = 'carrossel-slides';
        slidesContainer.style.transform = `translateX(-${this.currentIndex * 100}%)`;
        
        // Adicionar imagens
        this.images.forEach((img, index) => {
            const slide = document.createElement('div');
            slide.className = 'carrossel-slide';
            slide.innerHTML = `
                <img src="${img}" alt="Imagem ${index + 1}" loading="lazy">
            `;
            slidesContainer.appendChild(slide);
        });
        
        // Controles
        const controls = document.createElement('div');
        controls.className = 'carrossel-controls';
        
        // Botão anterior
        const prevBtn = document.createElement('button');
        prevBtn.className = 'carrossel-btn prev';
        prevBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';
        prevBtn.addEventListener('click', () => this.prev());
        
        // Botão próximo
        const nextBtn = document.createElement('button');
        nextBtn.className = 'carrossel-btn next';
        nextBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
        nextBtn.addEventListener('click', () => this.next());
        
        // Indicadores
        const indicators = document.createElement('div');
        indicators.className = 'carrossel-indicators';
        
        this.images.forEach((_, index) => {
            const indicator = document.createElement('button');
            indicator.className = `carrossel-indicator ${index === this.currentIndex ? 'active' : ''}`;
            indicator.addEventListener('click', () => this.goTo(index));
            indicators.appendChild(indicator);
        });
        
        // Montar estrutura
        controls.appendChild(prevBtn);
        controls.appendChild(nextBtn);
        
        carrossel.appendChild(slidesContainer);
        carrossel.appendChild(controls);
        carrossel.appendChild(indicators);
        
        this.container.appendChild(carrossel);
        
        // Atualizar indicadores
        this.updateIndicators();
    }

    updateIndicators() {
        const indicators = this.container.querySelectorAll('.carrossel-indicator');
        indicators.forEach((indicator, index) => {
            indicator.classList.toggle('active', index === this.currentIndex);
        });
    }

    next() {
        this.currentIndex = (this.currentIndex + 1) % this.images.length;
        this.updateSlide();
        this.resetAutoPlay();
    }

    prev() {
        this.currentIndex = (this.currentIndex - 1 + this.images.length) % this.images.length;
        this.updateSlide();
        this.resetAutoPlay();
    }

    goTo(index) {
        this.currentIndex = index;
        this.updateSlide();
        this.resetAutoPlay();
    }

    updateSlide() {
        const slidesContainer = this.container.querySelector('.carrossel-slides');
        if (slidesContainer) {
            slidesContainer.style.transform = `translateX(-${this.currentIndex * 100}%)`;
            slidesContainer.style.transition = 'transform 0.5s ease-in-out';
        }
        this.updateIndicators();
    }

    startAutoPlay() {
        if (this.images.length > 1) {
            this.interval = setInterval(() => this.next(), this.autoPlaySpeed);
        }
    }

    stopAutoPlay() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }

    resetAutoPlay() {
        this.stopAutoPlay();
        this.startAutoPlay();
    }

    addEventListeners() {
        // Pausar autoplay ao interagir
        this.container.addEventListener('mouseenter', () => this.stopAutoPlay());
        this.container.addEventListener('mouseleave', () => this.startAutoPlay());
        
        // Touch/swipe para mobile
        let touchStartX = 0;
        let touchEndX = 0;
        
        this.container.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        });
        
        this.container.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            this.handleSwipe(touchStartX, touchEndX);
        });
    }

    handleSwipe(startX, endX) {
        const swipeThreshold = 50; // Mínimo de pixels para considerar swipe
        
        if (startX - endX > swipeThreshold) {
            this.next(); // Swipe para esquerda
        } else if (endX - startX > swipeThreshold) {
            this.prev(); // Swipe para direita
        }
    }

    destroy() {
        this.stopAutoPlay();
        this.container.innerHTML = '';
    }
}

// CSS para o carrossel (adicione ao seu CSS)
const carrosselCSS = `
.carrossel {
    position: relative;
    overflow: hidden;
    border-radius: 10px;
}

.carrossel-slides {
    display: flex;
    transition: transform 0.5s ease-in-out;
}

.carrossel-slide {
    min-width: 100%;
    height: 400px;
}

.carrossel-slide img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.carrossel-controls {
    position: absolute;
    top: 50%;
    width: 100%;
    display: flex;
    justify-content: space-between;
    transform: translateY(-50%);
    padding: 0 10px;
}

.carrossel-btn {
    background: rgba(0, 0, 0, 0.5);
    color: white;
    border: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.3s;
}

.carrossel-btn:hover {
    background: rgba(0, 0, 0, 0.8);
}

.carrossel-indicators {
    position: absolute;
    bottom: 20px;
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    gap: 10px;
}

.carrossel-indicator {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: none;
    background: rgba(255, 255, 255, 0.5);
    cursor: pointer;
    transition: background 0.3s;
}

.carrossel-indicator.active {
    background: white;
    transform: scale(1.2);
}

@media (max-width: 768px) {
    .carrossel-slide {
        height: 300px;
    }
    
    .carrossel-btn {
        width: 35px;
        height: 35px;
    }
}
`;

// Adicionar CSS ao documento
if (!document.querySelector('#carrossel-css')) {
    const style = document.createElement('style');
    style.id = 'carrossel-css';
    style.textContent = carrosselCSS;
    document.head.appendChild(style);
}