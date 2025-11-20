// Управление анимациями на основе позиции скролла
const textBoxes = document.querySelectorAll('.text-box');
const slides = document.querySelectorAll('.slide');

const PROGRESS_STORAGE_KEY = 'bankingProgress_v1';
const STEP_WORD_SEARCH = 1;
const STEP_FILL_BLANKS = 2;
const STEP_QUIZ = 3;
const STEP_DEPOSIT = 4;
const STEP_CARDS = 5;

function getDefaultProgress() {
    return {
        currentStep: 0,
        wordSearch: {
            grid: null,
            foundWords: [],
            completed: false
        },
        fillBlanks: {
            placements: {},
            completed: false
        },
        quiz: {
            currentIndex: 0,
            answers: [],
            correctCount: 0,
            completed: false
        },
        deposit: {
            selectedOption: null,
            completed: false
        },
        cards: {
            answers: {},
            completed: false
        }
    };
}

function deepMerge(target, source) {
    const result = Array.isArray(target) ? [...target] : { ...target };
    Object.keys(source || {}).forEach(key => {
        const sourceValue = source[key];
        if (sourceValue && typeof sourceValue === 'object' && !Array.isArray(sourceValue)) {
            const base = target && target[key] && typeof target[key] === 'object' ? target[key] : {};
            result[key] = deepMerge(base, sourceValue);
        } else {
            result[key] = sourceValue;
        }
    });
    return result;
}

function loadProgress() {
    const defaults = getDefaultProgress();
    if (typeof window === 'undefined' || !window.localStorage) {
        return defaults;
    }
    try {
        const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
        if (!raw) {
            return defaults;
        }
        const parsed = JSON.parse(raw);
        return deepMerge(defaults, parsed);
    } catch (error) {
        console.warn('Не удалось загрузить прогресс:', error);
        return defaults;
    }
}

function saveProgress() {
    if (typeof window === 'undefined' || !window.localStorage) {
        return;
    }
    try {
        window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progressData));
    } catch (error) {
        console.warn('Не удалось сохранить прогресс:', error);
    }
}

function cloneGrid(grid) {
    return (grid || []).map(row => row.map(cell => ({ ...cell })));
}

function markStepComplete(stepIndex) {
    if (progressData.currentStep < stepIndex) {
        progressData.currentStep = stepIndex;
    }
}

let progressData = loadProgress();

// Функция для запуска анимации
function triggerAnimation(slide) {
    const textBox = slide.querySelector('.text-box');
    const logo = slide.querySelector('.logo');
    const images = slide.querySelectorAll('img:not(.logo)');
    
    if (textBox && !textBox.classList.contains('animate')) {
        textBox.classList.add('animate');
    }
    
    if (logo && !slide.classList.contains('animate')) {
        slide.classList.add('animate');
    }
    
    if (images.length > 0) {
        slide.classList.add('animate');
    }
}

// Функция для сброса анимации
function resetAnimation(slide) {
    const textBox = slide.querySelector('.text-box');
    if (textBox) {
        textBox.classList.remove('animate');
    }
    slide.classList.remove('animate');
}

// Обработчик скролла
function handleScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const windowHeight = window.innerHeight;
    const currentSlideIndex = Math.round(scrollTop / windowHeight);

    // Сброс всех анимаций
    slides.forEach(slide => {
        resetAnimation(slide);
    });

    // Запуск анимации для текущего слайда
    if (currentSlideIndex >= 0 && currentSlideIndex < slides.length) {
        const currentSlide = slides[currentSlideIndex];
        if (currentSlide) {
            triggerAnimation(currentSlide);
        }
    }
}

// Запуск анимации для первого слайда при загрузке
window.addEventListener('load', () => {
    const firstSlide = slides[0];
    if (firstSlide) {
        triggerAnimation(firstSlide);
    }
});

// Обработчик скролла
window.addEventListener('scroll', handleScroll);

// Обработчик прокрутки колёсиком с улучшенной плавностью
let isScrolling = false;
let scrollTimeout;
let wordSearchCompleted = !!(progressData.wordSearch && progressData.wordSearch.completed);
let quizCompleted = !!(progressData.quiz && progressData.quiz.completed);
let depositCompleted = !!(progressData.deposit && progressData.deposit.completed);

function canGoNextFrom(index) {
    if (index < 0 || index >= slides.length) return true;
    const slideId = slides[index].id;
    if (slideId === 'slideMiniGames') return !!cardsAnswered;
    if (slideId === 'slideWordSearch') return !!wordSearchCompleted;
    if (slideId === 'slideQuiz') return !!quizCompleted;
    if (slideId === 'slideFillBlanks') return !!blanksAnswered;
    if (slideId === 'slideDepositCalculation') return !!depositCompleted;
    return true;
}

// Функция для принудительного перехода к следующему слайду (игнорирует проверки)
// Можно вызвать из консоли: skipToNext() или использовать Shift+PageDown
window.skipToNext = function() {
    if (isScrolling) return;
    const slides = document.querySelectorAll('.slide');
    const currentScroll = window.scrollY;
    let currentSlideIndex = Math.round(currentScroll / window.innerHeight);
    
    if (currentSlideIndex < slides.length - 1) {
        isScrolling = true;
        slides[currentSlideIndex + 1].scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
        setTimeout(() => { isScrolling = false; }, 1200);
    }
};

// Функция для принудительного перехода к предыдущему слайду
window.skipToPrev = function() {
    if (isScrolling) return;
    const slides = document.querySelectorAll('.slide');
    const currentScroll = window.scrollY;
    let currentSlideIndex = Math.round(currentScroll / window.innerHeight);
    
    if (currentSlideIndex > 0) {
        isScrolling = true;
        slides[currentSlideIndex - 1].scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
        setTimeout(() => { isScrolling = false; }, 1200);
    }
};

window.addEventListener('wheel', (e) => {
    e.preventDefault(); // Предотвращаем стандартную прокрутку
    
    if (isScrolling) return; // Предотвращаем множественные события
    isScrolling = true;

    const delta = e.deltaY; // Определяем направление прокрутки
    const windowHeight = window.innerHeight;
    const currentScroll = window.scrollY;
    let currentSlideIndex = Math.round(currentScroll / windowHeight);

    if (delta > 0 && currentSlideIndex < slides.length - 1) {
        // Прокрутка вниз только если разрешено
        if (canGoNextFrom(currentSlideIndex)) {
        slides[currentSlideIndex + 1].scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
        }
    } else if (delta < 0 && currentSlideIndex > 0) {
        // Прокрутка вверх с плавным переходом
        slides[currentSlideIndex - 1].scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
    }

    // Очищаем предыдущий таймаут
    clearTimeout(scrollTimeout);
    
    // Уменьшенная задержка для более отзывчивого ощущения
    scrollTimeout = setTimeout(() => {
        isScrolling = false;
    }, 600); // Уменьшил задержку для более быстрого отклика
}, { passive: false });

// Поддержка стрелок для перелистывания с улучшенной плавностью
document.addEventListener('keydown', (e) => {
    if (isScrolling) return; // Предотвращаем множественные события
    
    const slides = document.querySelectorAll('.slide');
    const currentScroll = window.scrollY;
    let currentSlideIndex = Math.round(currentScroll / window.innerHeight);

    // Shift+PageDown или Shift+PageUp - принудительный переход (игнорирует проверки)
    if (e.shiftKey && e.key === 'PageDown' && currentSlideIndex < slides.length - 1) {
        window.skipToNext();
        return;
    } else if (e.shiftKey && e.key === 'PageUp' && currentSlideIndex > 0) {
        window.skipToPrev();
        return;
    }

    if (e.key === 'ArrowDown' && currentSlideIndex < slides.length - 1) {
        if (!canGoNextFrom(currentSlideIndex)) {
            return;
        }
        isScrolling = true;
        slides[currentSlideIndex + 1].scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
        setTimeout(() => { isScrolling = false; }, 1200);
    } else if (e.key === 'ArrowUp' && currentSlideIndex > 0) {
        isScrolling = true;
        slides[currentSlideIndex - 1].scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
        setTimeout(() => { isScrolling = false; }, 1200);
    }
});

function renderAllProgressDots() {
    const dotsList = document.getElementById('progressDots');
    const slides = document.querySelectorAll('.slide');
    dotsList.innerHTML = '';
    // Добавляем 2 невидимых кружка перед первым
    for (let i = 0; i < 2; i++) {
        const dot = document.createElement('div');
        dot.className = 'progress-dot invisible-spacer';
        dot.textContent = '';
        dotsList.appendChild(dot);
    }
    // Добавляем реальные кружки с номерами
    for (let i = 0; i < slides.length; i++) {
        const dot = document.createElement('div');
        dot.className = 'progress-dot';
        dot.textContent = i+1;
        dotsList.appendChild(dot);
    }
    // Добавляем 2 невидимых кружка после последнего
    for (let i = 0; i < 2; i++) {
        const dot = document.createElement('div');
        dot.className = 'progress-dot invisible-spacer';
        dot.textContent = '';
        dotsList.appendChild(dot);
    }
}
function setAnimatedDotsWindow() {
    const dotsList = document.getElementById('progressDots');
    const dots = Array.from(dotsList.children);
    const slides = document.querySelectorAll('.slide');
    const slideCount = slides.length;
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    let current = Math.round(scrollTop / window.innerHeight);
    if (current < 0) current = 0;
    if (current >= slideCount) current = slideCount - 1;

    // Учитываем, что у нас 2 невидимых спейсера перед реальными кружками
    const realCurrentIdx = current + 2;

    dots.forEach((dot, idx) => {
        dot.classList.remove('mid','near','far','visible');
        const dist = Math.abs(idx - realCurrentIdx);
        if (dist === 0) {
            dot.classList.add('mid','visible');
        } else if (dist === 1) {
            dot.classList.add('near','visible');
        } else if (dist === 2) {
            dot.classList.add('far','visible');
        } else {
            dot.classList.remove('visible');
        }
    });
    // Центрируем активный dot (идеал: третий кружок — mid)
    // Теперь это просто "центр окна = 2", т.к. у нас всегда 2 невидимых перед первым реальным
    const midIndex = 2;
    let offset = (realCurrentIdx - midIndex) * 67;
    dotsList.style.transform = `translateY(${-offset}px)`;
}
// инициализация и бинды
window.addEventListener('load', ()=>{ renderAllProgressDots(); setAnimatedDotsWindow(); });
window.addEventListener('resize', setAnimatedDotsWindow);
window.addEventListener('scroll', setAnimatedDotsWindow);

/* =============================================
   МИНИ-ИГРЫ: КАРТОЧКИ С ВВОДОМ ОТВЕТОВ
   ============================================= */
let isScrollBlocked = !(progressData.cards && progressData.cards.completed);
let cardsAnswered = !!(progressData.cards && progressData.cards.completed);

// === ПРОВЕРКА ВСЕХ КАРТОЧЕК ===
function checkAllCards() {
    const cards = document.querySelectorAll('.game-card');
    const feedback = document.getElementById('gameFeedback');
    
    let correctCount = 0;
    let totalCards = cards.length;
    const incorrectCards = [];

    if (!progressData.cards || typeof progressData.cards !== 'object') {
        progressData.cards = { answers: {}, completed: false };
    }
    if (!progressData.cards.answers) {
        progressData.cards.answers = {};
    }
    
    cards.forEach((card, idx) => {
        const input = card.querySelector('.card-input');
        const correctAnswer = card.dataset.answer;
        const userAnswer = input.value.trim();
        const cardId = card.dataset.cardId || String(idx);
        card.dataset.cardId = cardId;
        progressData.cards.answers[cardId] = userAnswer;
        
        // Убираем предыдущие классы
        card.classList.remove('correct', 'incorrect');
        
        // Проверяем ответ
        if (userAnswer === correctAnswer) {
            card.classList.add('correct');
            correctCount++;
        } else if (userAnswer !== '') {
            card.classList.add('incorrect');
            incorrectCards.push(card);
        }
    });
    
    // Показываем результат
    feedback.className = 'game-feedback show-result';
    
    if (correctCount === totalCards) {
        feedback.textContent = `🎉 Отлично! Все ответы верны! (${correctCount}/${totalCards})`;
        feedback.classList.add('success');
        
        // Разблокируем скролл и показываем кнопку "Далее"
        isScrollBlocked = false;
        cardsAnswered = true;
        setTimeout(() => {
            const nextBtn = document.getElementById('goToNext');
            if (nextBtn) {
                nextBtn.classList.remove('hidden');
            }
            const congratsSlide = document.getElementById('slideCongrats');
            if (congratsSlide) {
                congratsSlide.scrollIntoView({ behavior: 'smooth' });
            }
        }, 1000);
        progressData.cards.completed = true;
        markStepComplete(STEP_CARDS);
    } else if (correctCount > 0) {
        feedback.textContent = `Хорошо! Правильных ответов: ${correctCount} из ${totalCards}. Попробуй ещё раз!`;
        feedback.classList.add('partial');
        progressData.cards.completed = false;
        cardsAnswered = false;
        isScrollBlocked = true;
        const nextBtn = document.getElementById('goToNext');
        if (nextBtn) {
            nextBtn.classList.add('hidden');
        }
    } else {
        feedback.textContent = 'Попробуй ещё раз! Внимательно прочитай вопросы.';
        feedback.classList.add('error');
        progressData.cards.completed = false;
        cardsAnswered = false;
        isScrollBlocked = true;
        const nextBtn = document.getElementById('goToNext');
        if (nextBtn) {
            nextBtn.classList.add('hidden');
        }
    }

    if (incorrectCards.length) {
        setTimeout(() => {
            incorrectCards.forEach(card => card.classList.remove('incorrect'));
        }, 2000);
    }

    saveProgress();
}

function restoreCardProgress(cards) {
    const answers = progressData.cards && progressData.cards.answers ? progressData.cards.answers : {};
    cards.forEach(card => {
        const input = card.querySelector('.card-input');
        const cardId = card.dataset.cardId;
        if (input && cardId && Object.prototype.hasOwnProperty.call(answers, cardId)) {
            input.value = answers[cardId];
            if (answers[cardId] && answers[cardId] === card.dataset.answer) {
                card.classList.add('correct');
            } else if (answers[cardId]) {
                card.classList.add('incorrect');
            }
        }
    });

    if (progressData.cards && progressData.cards.completed) {
        cardsAnswered = true;
        isScrollBlocked = false;
        markStepComplete(STEP_CARDS);
        const feedback = document.getElementById('gameFeedback');
        if (feedback) {
            feedback.className = 'game-feedback show-result success';
            feedback.textContent = `🎉 Отлично! Все ответы верны! (${cards.length}/${cards.length})`;
        }
        const nextBtn = document.getElementById('goToNext');
        if (nextBtn) {
            nextBtn.classList.remove('hidden');
        }
        saveProgress();
    }
}

// === КНОПКА "ДАЛЕЕ" (ПЕРЕХОД К WORD SEARCH) ===
document.addEventListener('DOMContentLoaded', () => {
    const cards = Array.from(document.querySelectorAll('.game-card'));
    cards.forEach((card, idx) => {
        const cardId = card.dataset.cardId || String(idx);
        card.dataset.cardId = cardId;
        const input = card.querySelector('.card-input');
        if (input) {
            input.addEventListener('input', () => {
                progressData.cards.answers[cardId] = input.value.trim();
                progressData.cards.completed = false;
                cardsAnswered = false;
                isScrollBlocked = true;
                card.classList.remove('correct', 'incorrect');
                const feedback = document.getElementById('gameFeedback');
                if (feedback) {
                    feedback.className = 'game-feedback';
                    feedback.textContent = '';
                }
                const nextBtn = document.getElementById('goToNext');
                if (nextBtn) {
                    nextBtn.classList.add('hidden');
                }
                saveProgress();
            });
        }
    });

    restoreCardProgress(cards);

    const goToNextBtn = document.getElementById('goToNext');
    if (goToNextBtn) {
        goToNextBtn.addEventListener('click', () => {
            const slides = document.querySelectorAll('.slide');
            const miniIndex = Array.from(slides).findIndex(s => s.id === 'slideMiniGames');
            if (miniIndex > -1 && miniIndex < slides.length - 1) {
                slides[miniIndex + 1].scrollIntoView({ behavior: 'smooth' });
            }
        });
    }
    
    // Обработка Enter в полях ввода
    document.querySelectorAll('.card-input').forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                checkAllCards();
            }
        });
    });

    const restartBtn = document.getElementById('restartJourney');
    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            localStorage.removeItem(PROGRESS_STORAGE_KEY);
            // Прокручиваем к первому слайду
            window.scrollTo({ top: 0, behavior: 'smooth' });
            // Ждем завершения прокрутки перед перезагрузкой
            setTimeout(() => {
                location.reload();
            }, 800);
        });
    }
});

// === БЛОКИРОВКА СКРОЛЛА ДО ПРОХОЖДЕНИЯ ===
window.addEventListener('wheel', e => {
    if (!isScrollBlocked) return;
    
    const slides = document.querySelectorAll('.slide');
    if (!slides.length) return;

    const current = Math.round(window.scrollY / window.innerHeight);
    const miniIndex = Array.from(slides).findIndex(s => s.id === 'slideMiniGames');

    if (miniIndex > -1 && current === miniIndex) {
        // Если мы на слайде с мини-играми и скролл заблокирован
    e.preventDefault();
    }
}, { passive: false });

/* =============================================
   WORD SEARCH (ПОИСК СЛОВ)
   ============================================= */
const GRID_SIZE = 20;
const WORDS_TO_FIND = [
    'ВКЛАД', 'ПРОЦЕНТЫ', 'БАНК', 'КАПИТАЛИЗАЦИЯ', 'СТРАХОВАНИЕ',
    'ДЕПОЗИТ', 'СРОК', 'СТАВКА', 'ЛИЦЕНЗИЯ', 'СБЕРЕЖЕНИЯ'
];

let wordGrid = progressData.wordSearch && progressData.wordSearch.grid
    ? cloneGrid(progressData.wordSearch.grid)
    : [];
let foundWords = new Set(progressData.wordSearch && progressData.wordSearch.foundWords
    ? progressData.wordSearch.foundWords
    : []);
let selectedCells = [];
let isSelecting = false;

// Генерация пустой сетки
function createEmptyGrid() {
    wordGrid = Array(GRID_SIZE).fill(null).map(() => 
        Array(GRID_SIZE).fill('').map(() => ({
            letter: '',
            isWord: false,
            wordId: null
        }))
    );
}

// Размещение слова в сетке
function placeWord(word, wordIndex) {
    const directions = [
        [0, 1],   // горизонталь
        [1, 0]    // вертикаль
    ];
    
    let attempts = 0;
    const maxAttempts = 100;
    
    while (attempts < maxAttempts) {
        const dir = directions[Math.floor(Math.random() * directions.length)];
        const row = Math.floor(Math.random() * GRID_SIZE);
        const col = Math.floor(Math.random() * GRID_SIZE);
        
        if (canPlaceWord(word, row, col, dir)) {
            for (let i = 0; i < word.length; i++) {
                const r = row + dir[0] * i;
                const c = col + dir[1] * i;
                wordGrid[r][c] = {
                    letter: word[i],
                    isWord: true,
                    wordId: wordIndex
                };
            }
            return true;
        }
        attempts++;
    }
    return false;
}

// Проверка возможности размещения слова
function canPlaceWord(word, row, col, dir) {
    for (let i = 0; i < word.length; i++) {
        const r = row + dir[0] * i;
        const c = col + dir[1] * i;
        
        if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) {
            return false;
        }
        
        if (wordGrid[r][c].letter !== '' && wordGrid[r][c].letter !== word[i]) {
            return false;
        }
    }
    return true;
}

// Заполнение пустых ячеек случайными буквами
function fillEmptyCells() {
    const letters = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЭЮЯ';
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            if (wordGrid[r][c].letter === '') {
                wordGrid[r][c].letter = letters[Math.floor(Math.random() * letters.length)];
            }
        }
    }
}

// Рендер сетки
function renderWordGrid() {
    const gridEl = document.getElementById('wordGrid');
    if (!gridEl) return;
    
    gridEl.innerHTML = '';
    
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const cell = document.createElement('div');
            cell.className = 'word-cell';
            cell.textContent = wordGrid[r][c].letter;
            cell.dataset.row = r;
            cell.dataset.col = c;
            
            cell.addEventListener('mousedown', startWordSelection);
            cell.addEventListener('mouseover', continueWordSelection);
            cell.addEventListener('mouseup', endWordSelection);
            cell.addEventListener('touchstart', handleTouchStart);
            cell.addEventListener('touchmove', handleTouchMove);
            cell.addEventListener('touchend', handleTouchEnd);
            
            gridEl.appendChild(cell);
}
    }
}

let selectionDirection = null; // 'horizontal' или 'vertical'

function findWordCells(word) {
    if (!wordGrid.length) return null;
    const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            for (const [dr, dc] of directions) {
                const cells = [];
                let matches = true;
                for (let i = 0; i < word.length; i++) {
                    const nr = r + dr * i;
                    const nc = c + dc * i;
                    if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) {
                        matches = false;
                        break;
                    }
                    if (wordGrid[nr][nc].letter !== word[i]) {
                        matches = false;
                        break;
                    }
                    cells.push({ row: nr, col: nc });
                }
                if (matches && cells.length === word.length) {
                    return cells;
                }
            }
        }
    }
    return null;
}

function markWordCellsAsFound(word) {
    const direct = findWordCells(word);
    const reverse = findWordCells(word.split('').reverse().join(''));
    const cells = direct || reverse || [];
    cells.forEach(({ row, col }) => {
        const cellEl = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cellEl) {
            cellEl.classList.add('found');
        }
    });
}

function restoreWordSearchState() {
    const savedWords = progressData.wordSearch && Array.isArray(progressData.wordSearch.foundWords)
        ? progressData.wordSearch.foundWords
        : [];
    foundWords = new Set(savedWords);

    savedWords.forEach(word => {
        markWordAsFound(word);
        markWordCellsAsFound(word);
    });

    updateProgress();

    if (savedWords.length === WORDS_TO_FIND.length) {
        wordSearchCompleted = true;
        progressData.wordSearch.completed = true;
        markStepComplete(STEP_WORD_SEARCH);
        const nextBtn = document.getElementById('goToNextFromWordSearch');
        if (nextBtn) {
            nextBtn.classList.remove('hidden');
        }
    }
    saveProgress();
}

// Начало выделения
function startWordSelection(e) {
    e.preventDefault();
    isSelecting = true;
    selectedCells = [];
    selectionDirection = null;
    clearSelection();

    const row = parseInt(e.target.dataset.row);
    const col = parseInt(e.target.dataset.col);
    selectedCells.push({row, col});
    e.target.classList.add('selected');
}

// Продолжение выделения
function continueWordSelection(e) {
    if (!isSelecting) return;
    
    const row = parseInt(e.target.dataset.row);
    const col = parseInt(e.target.dataset.col);
    
    // Пропускаем если ячейка уже выбрана
    if (selectedCells.some(c => c.row === row && c.col === col)) {
            return; 
        }
    
    // Определяем направление выделения
    if (selectedCells.length === 1) {
        const first = selectedCells[0];
        const deltaRow = row - first.row;
        const deltaCol = col - first.col;
        
        // Проверяем, что выделение идет строго по одной линии
        if (deltaRow === 0 && deltaCol !== 0) {
            selectionDirection = 'horizontal';
        } else if (deltaRow !== 0 && deltaCol === 0) {
            selectionDirection = 'vertical';
    } else {
            // Диагональ - не разрешена
            return;
        }
    } else {
        // Проверяем, что новое выделение соответствует текущему направлению
        if (selectionDirection === 'horizontal') {
            const first = selectedCells[0];
            if (row !== first.row) {
                // Не на той же горизонтальной линии
                return;
            }
            // Проверяем, что ячейка соседняя
            const last = selectedCells[selectedCells.length - 1];
            const deltaCol = col - last.col;
            if (Math.abs(deltaCol) !== 1) {
                return;
            }
        } else if (selectionDirection === 'vertical') {
            const first = selectedCells[0];
            if (col !== first.col) {
                // Не на той же вертикальной линии
                return;
            }
            // Проверяем, что ячейка соседняя
            const last = selectedCells[selectedCells.length - 1];
            const deltaRow = row - last.row;
            if (Math.abs(deltaRow) !== 1) {
                return;
            }
        }
    }
    
    selectedCells.push({row, col});
    e.target.classList.add('selected');
}

// Конец выделения
function endWordSelection() {
    if (!isSelecting) return;
    isSelecting = false;
    
    // Проверяем только если выделено хотя бы 3 буквы
    if (selectedCells.length >= 3) {
        checkSelectedWord();
    }
    
    clearSelection();
    selectedCells = [];
    selectionDirection = null;
}

// Проверка выделенного слова
function checkSelectedWord() {
    // Сортируем ячейки по направлению выделения
    let sortedCells = [...selectedCells];
    if (selectionDirection === 'horizontal') {
        sortedCells.sort((a, b) => a.col - b.col);
    } else if (selectionDirection === 'vertical') {
        sortedCells.sort((a, b) => a.row - b.row);
    }
    
    const word = sortedCells.map(c => wordGrid[c.row][c.col].letter).join('');
    const reverseWord = word.split('').reverse().join('');
    
    WORDS_TO_FIND.forEach((targetWord, index) => {
        if ((word === targetWord || reverseWord === targetWord) && !foundWords.has(targetWord)) {
            foundWords.add(targetWord);
            markWordAsFound(targetWord);
            updateProgress();
            progressData.wordSearch.foundWords = Array.from(foundWords);

            // Подсвечиваем найденные ячейки
            sortedCells.forEach(c => {
                const cellEl = document.querySelector(`[data-row="${c.row}"][data-col="${c.col}"]`);
                if (cellEl) {
                    cellEl.classList.add('found');
                }
            });
            
            if (foundWords.size === WORDS_TO_FIND.length) {
                wordSearchCompleted = true;
                progressData.wordSearch.completed = true;
                markStepComplete(STEP_WORD_SEARCH);
                setTimeout(() => {
                    document.getElementById('goToNextFromWordSearch').classList.remove('hidden');
                }, 500);
            }
            saveProgress();
        }
    });
}

// Отметка слова как найденного
function markWordAsFound(word) {
    const listItems = document.querySelectorAll('.words-list li');
    listItems.forEach(item => {
        if (item.dataset.word === word) {
            item.classList.add('found');
        }
    });
}

// Обновление прогресса
function updateProgress() {
    const countEl = document.getElementById('foundCount');
    if (countEl) {
        countEl.textContent = foundWords.size;
    }
}

// Очистка выделения
function clearSelection() {
    document.querySelectorAll('.word-cell.selected').forEach(cell => {
        if (!cell.classList.contains('found')) {
            cell.classList.remove('selected');
        }
    });
}

// Touch события
let touchStartCell = null;
function handleTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const target = document.elementFromPoint(touch.clientX, touch.clientY);
    if (target && target.classList.contains('word-cell')) {
        startWordSelection({target, preventDefault: () => {}});
    }
}

function handleTouchMove(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const target = document.elementFromPoint(touch.clientX, touch.clientY);
    if (target && target.classList.contains('word-cell')) {
        continueWordSelection({target});
    }
}

function handleTouchEnd(e) {
    e.preventDefault();
    endWordSelection();
}

// Инициализация Word Search
function initWordSearch() {
    if (progressData.wordSearch && progressData.wordSearch.grid) {
        wordGrid = cloneGrid(progressData.wordSearch.grid);
    } else {
        createEmptyGrid();

        // Размещаем слова (только горизонталь и вертикаль)
        WORDS_TO_FIND.forEach((word, index) => {
            let placed = false;
            let attempts = 0;
            while (!placed && attempts < 200) {
                placed = placeWord(word, index);
                attempts++;
            }
            if (!placed) {
                console.warn(`Не удалось разместить слово: ${word}`);
            }
        });

        // Заполняем пустые ячейки
        fillEmptyCells();

        progressData.wordSearch.grid = cloneGrid(wordGrid);
        progressData.wordSearch.foundWords = [];
        progressData.wordSearch.completed = false;
        foundWords = new Set();
        wordSearchCompleted = false;
        saveProgress();
    }

    // Рендерим сетку
    renderWordGrid();
    restoreWordSearchState();
}

// Инициализация при загрузке
window.addEventListener('load', () => {
    if (document.getElementById('wordGrid')) {
        initWordSearch();
}

    // Кнопка "Завершить" из Word Search
    const goToNextFromWordSearch = document.getElementById('goToNextFromWordSearch');
    if (goToNextFromWordSearch) {
        goToNextFromWordSearch.addEventListener('click', () => {
    const slides = document.querySelectorAll('.slide');
            const wordIndex = Array.from(slides).findIndex(s => s.id === 'slideWordSearch');
            if (wordIndex > -1 && wordIndex < slides.length - 1) {
                slides[wordIndex + 1].scrollIntoView({ behavior: 'smooth' });
    }
});
    }
    
    // Кнопка "Далее" из Fill Blanks
    const goToNextFromBlanks = document.getElementById('goToNextFromBlanks');
    if (goToNextFromBlanks) {
        goToNextFromBlanks.addEventListener('click', () => {
            const depositSlide = document.getElementById('slideDepositCalculation');
            if (depositSlide) {
                depositSlide.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }
    
    // Инициализация викторины
    if (document.getElementById('quizQuestion')) {
        initQuiz();
    }
    
    // Инициализация задания с заполнением пропусков
    if (document.getElementById('definitionsText')) {
        initFillBlanks();
    }
    
    // Инициализация задания с выбором вклада
    if (document.getElementById('depositOptions')) {
        initDepositCalculation();
    }
});

/* =============================================
   QUIZ (ВИКТОРИНА ВЕРНО/НЕВЕРНО)
   ============================================= */
const QUIZ_QUESTIONS = [
    {
        text: "Верно ли утверждение, что вклад можно открыть в любом возрасте?",
        answer: false // Нет
    },
    {
        text: "Верно ли утверждение, что вклад можно открыть только по паспорту гражданина РФ?",
        answer: true // Да
    },
    {
        text: "Верно ли утверждение, что при досрочном снятии вклада, вы не потеряете проценты?",
        answer: false // Нет
    },
    {
        text: "Верно ли утверждение, что ставка по вкладам зависит от ставки ЦБ РФ?",
        answer: true // Да
    },
    {
        text: "Верно ли утверждение, что чем выше ставка по вкладу тем меньше дохода?",
        answer: false // Нет
    },
    {
        text: "Верно ли утверждение, что вклады застрахованы государством?",
        answer: true // Да
    },
    {
        text: "Верно ли утверждение, что вклад это хороший финансовый инструмент?",
        answer: true // Да
    },
    {
        text: "Верно ли утверждение, что открыть вклад можно онлайн в мобильном приложении?",
        answer: true // Да
    },
    {
        text: "Верно ли утверждение, что взимается комиссия за пополнение средств вклада?",
        answer: false // Нет
    },
    {
        text: "Верно ли утверждение, что если не закрыть вклад в день окончания срока, то он автоматически не продлевается?",
        answer: false // Нет (автоматически продлевается)
    },
    {
        text: "Верно ли утверждение, что доход по вкладу не облагается налогом на доходы физического лица?",
        answer: false // Нет (облагается, если выше лимита)
    }
];

let currentQuestionIndex = progressData.quiz ? (progressData.quiz.currentIndex || 0) : 0;
let quizAnswered = progressData.quiz ? (progressData.quiz.correctCount || 0) : 0; // Правильные ответы

function initQuiz() {
    const quizState = progressData.quiz || {};
    currentQuestionIndex = Math.min(quizState.currentIndex || 0, QUIZ_QUESTIONS.length);
    quizAnswered = quizState.correctCount || 0;
    updateQuizCounter(currentQuestionIndex);

    // Обработчики кнопок
    const yesBtn = document.getElementById('quizYesBtn');
    const noBtn = document.getElementById('quizNoBtn');
    
    if (yesBtn) {
        yesBtn.addEventListener('click', () => handleAnswer(true));
    }
    
    if (noBtn) {
        noBtn.addEventListener('click', () => handleAnswer(false));
    }
    
    // Кнопка "Далее"
    const goToNextFromQuiz = document.getElementById('goToNextFromQuiz');
    if (goToNextFromQuiz) {
        goToNextFromQuiz.addEventListener('click', () => {
    const slides = document.querySelectorAll('.slide');
            const quizIndex = Array.from(slides).findIndex(s => s.id === 'slideQuiz');
            if (quizIndex > -1 && quizIndex < slides.length - 1) {
                slides[quizIndex + 1].scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    if (quizState.completed || currentQuestionIndex >= QUIZ_QUESTIONS.length) {
        completeQuiz({ fromRestore: true });
    } else if (currentQuestionIndex < QUIZ_QUESTIONS.length) {
        showQuestion(currentQuestionIndex);
    }
}

function showQuestion(index) {
    if (index >= QUIZ_QUESTIONS.length) {
        return;
    }
    
    const questionEl = document.getElementById('quizQuestion');
    const feedbackEl = document.getElementById('quizFeedback');
    const yesBtn = document.getElementById('quizYesBtn');
    const noBtn = document.getElementById('quizNoBtn');
    
    if (questionEl) {
        questionEl.textContent = QUIZ_QUESTIONS[index].text;
    }
    
    // Скрываем фидбек
    if (feedbackEl) {
        feedbackEl.className = 'quiz-feedback';
        feedbackEl.textContent = '';
    }
    
    // Включаем кнопки
    if (yesBtn) {
        yesBtn.disabled = false;
    }
    if (noBtn) {
        noBtn.disabled = false;
    }
    
    // Обновляем счетчик (показываем сколько вопросов отвечено)
    updateQuizCounter(currentQuestionIndex);
}

function handleAnswer(userAnswer) {
    const questionIndex = currentQuestionIndex;
    const currentQuestion = QUIZ_QUESTIONS[questionIndex];
    const correct = currentQuestion.answer === userAnswer;
    
    const feedbackEl = document.getElementById('quizFeedback');
    const yesBtn = document.getElementById('quizYesBtn');
    const noBtn = document.getElementById('quizNoBtn');
    
    // Отключаем кнопки
    if (yesBtn) {
        yesBtn.disabled = true;
    }
    if (noBtn) {
        noBtn.disabled = true;
    }
    
    // Показываем фидбек
    if (feedbackEl) {
        feedbackEl.className = 'quiz-feedback show';
        if (correct) {
            feedbackEl.classList.add('correct');
            feedbackEl.textContent = '✓ Правильно!';
    } else {
            feedbackEl.classList.add('incorrect');
            feedbackEl.textContent = '✗ Неправильно';
        }
    }
    
    if (correct) {
        quizAnswered++;
        progressData.quiz.correctCount = quizAnswered;
    }

    if (!Array.isArray(progressData.quiz.answers)) {
        progressData.quiz.answers = [];
    }
    progressData.quiz.answers[questionIndex] = { answer: userAnswer, correct };
    if (correct) {
        progressData.quiz.currentIndex = Math.min(questionIndex + 1, QUIZ_QUESTIONS.length);
        progressData.quiz.completed = progressData.quiz.currentIndex >= QUIZ_QUESTIONS.length;
    }
    saveProgress();
    
    // Обновляем счетчик после ответа
    updateQuizCounter(progressData.quiz.currentIndex);

    setTimeout(() => {
        if (correct) {
            currentQuestionIndex++;
            if (currentQuestionIndex < QUIZ_QUESTIONS.length) {
                showQuestion(currentQuestionIndex);
            } else {
                completeQuiz();
            }
        } else {
            showQuestion(currentQuestionIndex);
        }
    }, 1500);
}

function completeQuiz({ fromRestore = false } = {}) {
    quizCompleted = true;
    progressData.quiz.completed = true;
    progressData.quiz.currentIndex = QUIZ_QUESTIONS.length;
    markStepComplete(STEP_QUIZ);

    updateQuizCounter(QUIZ_QUESTIONS.length);

    const yesBtn = document.getElementById('quizYesBtn');
    const noBtn = document.getElementById('quizNoBtn');
    if (yesBtn) yesBtn.disabled = true;
    if (noBtn) noBtn.disabled = true;

    const goToNextFromQuiz = document.getElementById('goToNextFromQuiz');
    if (goToNextFromQuiz) {
        goToNextFromQuiz.classList.remove('hidden');
    }

    const feedbackEl = document.getElementById('quizFeedback');
    if (feedbackEl) {
        feedbackEl.className = 'quiz-feedback show correct';
        feedbackEl.textContent = `🎉 Все вопросы выполнены! Правильных ответов: ${quizAnswered} из ${QUIZ_QUESTIONS.length}`;
    }

    if (fromRestore) {
        const questionEl = document.getElementById('quizQuestion');
        if (questionEl) {
            questionEl.textContent = 'Все вопросы уже пройдены!';
        }
    }

    saveProgress();
}

function updateQuizCounter(answeredCount) {
    const counterEl = document.getElementById('quizCounter');
    if (counterEl) {
        // Показываем количество отвеченных вопросов
        counterEl.textContent = answeredCount || currentQuestionIndex;
    }
}

/* =============================================
   FILL BLANKS (ЗАПОЛНЕНИЕ ПРОПУСКОВ)
   ============================================= */
const FILL_BLANKS_TEXT = `СРОК \\ВКЛАДА\\ – определённый договором \\срок\\ хранения в банке \\внесённой\\ суммы, в течение или по окончании которого на сумму вклада начисляются \\проценты\\. ПОПОЛНЯЕМЫЙ \\ВКЛАД\\ – это вклад, который предусматривает возможность в любое время \\вносить\\ на счёт \\дополнительные\\ денежные средства. ДОГОВОР \\БАНКОВСКОГО\\ ВКЛАДА (депозитный договор) - соглашение, в силу которого одна сторона (\\банк\\), принявшая поступившую от другой стороны (\\вкладчика\\) или поступившую для неё денежную \\сумму\\ (вклад), обязуется возвратить сумму вклада и выплатить проценты на неё на условиях и в порядке, предусмотренных \\договором\\. Договор банковского вклада должен быть оформлен в письменной форме. ПРОЦЕНТНАЯ \\СТАВКА\\ ПО ВКЛАДУ — ставка, определяющая \\вознаграждение\\, которое получает клиент за размещение своих средств во вклад. Под \\процентной\\ ставкой обычно подразумевается \\годовая\\ процентная ставка. ВКЛАД ДО ВОСТРЕБОВАНИЯ (или депозит до востребования) — \\банковский\\ вклад, \\возвращаемый\\ вкладчику полностью или частично по первому его требованию.`;

let blanksAnswered = !!(progressData.fillBlanks && progressData.fillBlanks.completed);

function initFillBlanks() {
    const definitionsText = document.getElementById('definitionsText');
    if (!definitionsText) return;
    
    // Используем разметку из HTML, собираем drop-зоны и подготавливаем банк слов
    DROPS = [];
    CHIPS = [];
    document.querySelectorAll('#slideFillBlanks .drop-zone').forEach((drop, idx) => {
        addDropEvents(drop);
        const ans = (drop.dataset.answer || '').toLowerCase().trim();
        const id = drop.dataset.blankId || String(idx);
        drop.dataset.blankId = id;
        DROPS.push({ id, answer: ans });
        CHIPS.push({ id, word: ans });
    });

    // Рендерим банк слов
    renderWordBank();

    // Применяем единую ширину всех зон по максимальному слову
    applyGlobalDropWidth();

    // Восстанавливаем сохранённые размещения слов
    restoreFillBlanksState();
    
    // Обработчик кнопки проверки
    const checkBtn = document.getElementById('checkBlanksBtn');
    if (checkBtn) {
        checkBtn.addEventListener('click', checkAllBlanks);
    }

    // Кнопка "Далее"
    const goToNextFromBlanks = document.getElementById('goToNextFromBlanks');
    if (goToNextFromBlanks) {
        goToNextFromBlanks.addEventListener('click', () => {
    const slides = document.querySelectorAll('.slide');
            const blanksIndex = Array.from(slides).findIndex(s => s.id === 'slideFillBlanks');
            if (blanksIndex > -1 && blanksIndex < slides.length - 1) {
                slides[blanksIndex + 1].scrollIntoView({ behavior: 'smooth' });
            }
        });
    }
}

let DROPS = [];
let CHIPS = [];

function persistFillBlanksState() {
    const placements = {};
    let allCorrect = true;
    const drops = document.querySelectorAll('#slideFillBlanks .drop-zone');
    drops.forEach(drop => {
        const blankId = drop.dataset.blankId || '';
        const chip = drop.querySelector('.word-chip');
        const word = chip ? (chip.dataset.word || '').toLowerCase().trim() : '';
        const answer = (drop.dataset.answer || '').toLowerCase().trim();
        if (blankId && word) {
            placements[blankId] = word;
        }
        if (!word || word !== answer) {
            allCorrect = false;
        }
    });
    progressData.fillBlanks.placements = placements;
    if (!allCorrect && progressData.fillBlanks.completed) {
        progressData.fillBlanks.completed = false;
        blanksAnswered = false;
        const nextBtn = document.getElementById('goToNextFromBlanks');
        if (nextBtn) {
            nextBtn.classList.add('hidden');
        }
    }
    saveProgress();
}

function restoreFillBlanksState() {
    const placements = progressData.fillBlanks && progressData.fillBlanks.placements
        ? progressData.fillBlanks.placements
        : {};

    const entries = Object.entries(placements);
    if (!entries.length) {
        if (progressData.fillBlanks && progressData.fillBlanks.completed) {
            progressData.fillBlanks.completed = false;
            blanksAnswered = false;
            const nextBtn = document.getElementById('goToNextFromBlanks');
            if (nextBtn) {
                nextBtn.classList.add('hidden');
            }
            saveProgress();
        }
        return;
    }

    entries.forEach(([blankId, word]) => {
        const drop = document.querySelector(`.drop-zone[data-blank-id="${blankId}"]`);
        if (!drop) return;
        const normalized = (word || '').toLowerCase().trim();
        const existing = drop.querySelector('.word-chip');
        if (existing && (existing.dataset.word || '').toLowerCase().trim() === normalized) {
            drop.classList.add('filled');
            return;
        }

        const allChips = Array.from(document.querySelectorAll('#slideFillBlanks .word-chip'));
        const candidate = allChips.find(chip => (chip.dataset.word || '').toLowerCase().trim() === normalized && chip.parentElement !== drop);
        if (!candidate) {
            return;
        }

        const previousParent = candidate.parentElement;
        if (previousParent && previousParent.classList && previousParent.classList.contains('drop-zone')) {
            previousParent.classList.remove('filled', 'correct', 'incorrect');
            previousParent.textContent = '';
        }

        drop.textContent = '';
        drop.appendChild(candidate);
        drop.classList.add('filled');
    });

    if (progressData.fillBlanks && progressData.fillBlanks.completed) {
        blanksAnswered = true;
        const nextBtn = document.getElementById('goToNextFromBlanks');
        if (nextBtn) {
            nextBtn.classList.remove('hidden');
        }
        checkAllBlanks({ silent: true });
    } else {
        const feedback = document.getElementById('blanksFeedback');
        if (feedback) {
            feedback.className = 'game-feedback';
            feedback.textContent = '';
        }
    }
}

function parseAndAddBlanks(container, text) {
    // Разбиваем на параграфы по двойным переводам строки
    const paragraphs = text.split(/\n{2,}/);
    paragraphs.forEach((paraText, paraIndex) => {
        const p = document.createElement('p');
        p.className = 'def-paragraph';
        let lastIndexLocal = 0;
        const localRegex = /\\([^\\]+)\\/g;
        let m;
        while ((m = localRegex.exec(paraText)) !== null) {
            // Текст до пропуска
            if (m.index > lastIndexLocal) {
                const before = paraText.substring(lastIndexLocal, m.index);
                if (before) p.appendChild(document.createTextNode(before));
            }
            // Drop-зона фиксированной ширины, чтобы не прыгал текст
            const drop = document.createElement('span');
            drop.className = 'drop-zone';
            const answer = m[1].toLowerCase().trim();
            drop.dataset.answer = answer;
            const blankId = `${paraIndex}-${m.index}`;
            drop.dataset.blankId = blankId;
            const minW = Math.max(70, answer.length * 10);
            drop.style.minWidth = `${minW}px`;
            drop.style.width = `${minW}px`;
            addDropEvents(drop);
            p.appendChild(drop);

            DROPS.push({ id: blankId, answer });
            CHIPS.push({ id: blankId, word: answer });

            lastIndexLocal = m.index + m[0].length;
        }
        // Хвост абзаца
        if (lastIndexLocal < paraText.length) {
            const after = paraText.substring(lastIndexLocal);
            if (after) p.appendChild(document.createTextNode(after));
        }
        container.appendChild(p);
    });
}

function renderWordBank() {
    const bank = document.getElementById('wordBankList');
    if (!bank) return;
    bank.innerHTML = '';
    const shuffled = [...CHIPS].sort(() => Math.random() - 0.5);
    shuffled.forEach(({ id, word }, idx) => {
        const chip = document.createElement('div');
        chip.className = 'word-chip';
        chip.draggable = true;
        chip.dataset.chipId = `${id}-${idx}`;
        chip.dataset.word = word;
        chip.textContent = word.toUpperCase();
        addChipEvents(chip);
        bank.appendChild(chip);
    });
}

function applyGlobalDropWidth() {
    if (!CHIPS.length) return;
    const maxLen = CHIPS.reduce((m, c) => Math.max(m, (c.word || '').length), 0);
    const px = Math.max(80, Math.round(maxLen * 11));
    document.querySelectorAll('#slideFillBlanks .drop-zone').forEach(drop => {
        drop.style.minWidth = px + 'px';
        drop.style.width = px + 'px';
    });
}

function addChipEvents(chip) {
    chip.addEventListener('dragstart', (e) => {
        const parent = chip.parentElement;
        const fromDropId = parent && parent.classList && parent.classList.contains('drop-zone')
            ? (parent.dataset.blankId || '')
            : '';
        e.dataTransfer.setData('text/plain', JSON.stringify({ chipId: chip.dataset.chipId, word: chip.dataset.word, fromDropId }));
        chip.dataset.prevDrop = fromDropId;
        setTimeout(() => chip.classList.add('dragging'), 0);
    });
    chip.addEventListener('dragend', () => {
        chip.classList.remove('dragging');
        const parent = chip.parentElement;
        const bank = document.getElementById('wordBankList');
        // Если чип не оказался внутри drop-zone — вернуть в банк
        if (!(parent && parent.classList && parent.classList.contains('drop-zone'))) {
            // Снять filled с источника, если он был
            const prevId = chip.dataset.prevDrop;
            if (prevId) {
                const sourceDrop = document.querySelector(`.drop-zone[data-blank-id="${prevId}"]`);
                if (sourceDrop) {
                    sourceDrop.classList.remove('filled','correct','incorrect');
                    // Текст уже пустой, просто очистим возможные пробелы
                    sourceDrop.textContent = '';
                }
                chip.dataset.prevDrop = '';
            }
            if (bank) {
                bank.appendChild(chip);
            }
        }
        persistFillBlanksState();
    });
}

function addDropEvents(drop) {
    drop.addEventListener('dragover', (e) => {
        e.preventDefault();
        drop.classList.add('over');
    });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', (e) => {
        e.preventDefault();
        drop.classList.remove('over');
        const data = e.dataTransfer.getData('text/plain');
        if (!data) return;
        const { chipId, fromDropId } = JSON.parse(data);
        const existing = drop.querySelector('.word-chip');
        const chip = document.querySelector(`.word-chip[data-chip-id="${chipId}"]`);
        const bank = document.getElementById('wordBankList');

        // Если переносим из другой зоны и в целевой пока пусто — очистим исходную зону (снимем filled)
        if (fromDropId && !existing) {
            const sourceDrop = document.querySelector(`.drop-zone[data-blank-id="${fromDropId}"]`);
            if (sourceDrop && sourceDrop !== drop) {
                sourceDrop.classList.remove('filled','correct','incorrect');
                sourceDrop.textContent = '';
            }
        }

        // Если в целевой зоне уже был чип — переносим его
        if (existing) {
            if (fromDropId) {
                // Меняем местами: существующий чип уходит в исходную drop-зону
                const sourceDrop = document.querySelector(`.drop-zone[data-blank-id="${fromDropId}"]`);
                if (sourceDrop) {
                    sourceDrop.textContent = '';
                    sourceDrop.appendChild(existing);
                    sourceDrop.classList.add('filled');
                } else if (bank) {
                    bank.appendChild(existing);
                }
            } else if (bank) {
                // Источник был из банка — существующий чип возвращаем в банк
                bank.appendChild(existing);
            }
        }

        if (chip) {
            drop.textContent = '';
            drop.appendChild(chip);
            drop.classList.add('filled');
        }
        persistFillBlanksState();
    });
}

function checkAllBlanks(options = {}) {
    const { silent = false } = options;
    const drops = document.querySelectorAll('#slideFillBlanks .drop-zone');
    const feedback = document.getElementById('blanksFeedback');
    let correctCount = 0;
    const totalBlanks = drops.length;

    drops.forEach(drop => {
        drop.classList.remove('correct', 'incorrect');
        const correctAnswer = (drop.dataset.answer || '').toLowerCase().trim();
        const chip = drop.querySelector('.word-chip');
        const userWord = chip ? (chip.dataset.word || '').toLowerCase().trim() : '';
        if (userWord && userWord === correctAnswer) {
            drop.classList.add('correct');
            correctCount++;
        } else if (userWord && !silent) {
            drop.classList.add('incorrect');
        }
    });

    const allCorrect = correctCount === totalBlanks;
    progressData.fillBlanks.completed = allCorrect;
    if (allCorrect) {
        blanksAnswered = true;
        markStepComplete(STEP_FILL_BLANKS);
    } else if (!silent) {
        blanksAnswered = false;
    }

    const nextBtn = document.getElementById('goToNextFromBlanks');
    if (nextBtn) {
        if (allCorrect) {
            nextBtn.classList.remove('hidden');
        } else if (!silent) {
            nextBtn.classList.add('hidden');
        }
    }

    if (feedback) {
        if (silent) {
            feedback.className = 'game-feedback';
            feedback.textContent = '';
        } else {
            feedback.className = 'game-feedback show-result';
            if (allCorrect) {
                feedback.textContent = `🎉 Отлично! Все пропуски заполнены верно! (${correctCount}/${totalBlanks})`;
                feedback.classList.add('success');
            } else if (correctCount > 0) {
                feedback.textContent = `Хорошо! Правильно заполнено: ${correctCount} из ${totalBlanks}. Попробуй ещё раз!`;
                feedback.classList.add('partial');
            } else {
                feedback.textContent = 'Попробуй ещё раз! Внимательно прочитай определения.';
                feedback.classList.add('error');
            }

            if (!allCorrect) {
                setTimeout(() => {
                    drops.forEach(drop => drop.classList.remove('incorrect'));
                }, 2000);
            }
        }
    }

    persistFillBlanksState();
    saveProgress();
    return allCorrect;
}

/* =============================================
   DEPOSIT CALCULATION (ВЫБОР ОПТИМАЛЬНОГО ВКЛАДА)
   ============================================= */
let selectedDepositOption = progressData.deposit ? progressData.deposit.selectedOption : null;
const CORRECT_DEPOSIT_ANSWER = "1"; // С капитализацией ежемесячно

function initDepositCalculation() {
    const options = Array.from(document.querySelectorAll('.deposit-option'));
    if (!options.length) return;

    options.forEach(option => {
        option.addEventListener('click', () => {
            // Убираем выделение со всех вариантов
            options.forEach(opt => opt.classList.remove('selected', 'correct', 'incorrect'));
            
            // Выделяем выбранный вариант
            option.classList.add('selected');
            selectedDepositOption = option.dataset.option;
            progressData.deposit.selectedOption = selectedDepositOption;
            if (progressData.deposit.completed) {
                progressData.deposit.completed = false;
                depositCompleted = false;
                const nextBtn = document.getElementById('goToNextFromDeposit');
                if (nextBtn) {
                    nextBtn.classList.add('hidden');
                }
            }
            const feedback = document.getElementById('depositFeedback');
            if (feedback) {
                feedback.className = 'game-feedback';
                feedback.textContent = '';
            }
            saveProgress();
        });
    });
    
    // Обработчик кнопки проверки
    const checkBtn = document.getElementById('checkDepositBtn');
    if (checkBtn) {
        checkBtn.addEventListener('click', checkDepositAnswer);
    }
    
    // Кнопка "Завершить"
    const goToNextFromDeposit = document.getElementById('goToNextFromDeposit');
    if (goToNextFromDeposit) {
        goToNextFromDeposit.addEventListener('click', () => {
            const slides = document.querySelectorAll('.slide');
            const depositIndex = Array.from(slides).findIndex(s => s.id === 'slideDepositCalculation');
            if (depositIndex > -1 && depositIndex < slides.length - 1) {
                slides[depositIndex + 1].scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    restoreDepositState(options);
}

function restoreDepositState(options) {
    const state = progressData.deposit || {};
    if (state.selectedOption) {
        selectedDepositOption = state.selectedOption;
        options.forEach(opt => {
            if (opt.dataset.option === selectedDepositOption) {
                opt.classList.add('selected');
            }
        });
    }

    if (state.completed) {
        depositCompleted = true;
        markStepComplete(STEP_DEPOSIT);
        const correctOption = options.find(opt => opt.dataset.option === CORRECT_DEPOSIT_ANSWER);
        if (correctOption) {
            correctOption.classList.add('correct', 'selected');
        }
        const feedback = document.getElementById('depositFeedback');
        if (feedback) {
            feedback.className = 'game-feedback show-result success';
            feedback.textContent = '🎉 Отлично! Правильный ответ! Вклад с ежемесячной капитализацией даёт максимальный доход.';
        }
        const nextBtn = document.getElementById('goToNextFromDeposit');
        if (nextBtn) {
            nextBtn.classList.remove('hidden');
        }
        saveProgress();
    }
}

function checkDepositAnswer() {
    const feedback = document.getElementById('depositFeedback');
    const options = document.querySelectorAll('.deposit-option');
    
    if (!selectedDepositOption) {
        if (feedback) {
            feedback.className = 'game-feedback show-result error';
            feedback.textContent = 'Пожалуйста, выберите вариант ответа!';
        }
        return;
    }
    
    // Убираем предыдущие классы
    options.forEach(opt => {
        opt.classList.remove('correct', 'incorrect');
    });
    
    const selectedOption = document.querySelector(`[data-option="${selectedDepositOption}"]`);
    progressData.deposit.selectedOption = selectedDepositOption;
    
    if (feedback) {
        feedback.className = 'game-feedback show-result';
        
        if (selectedDepositOption === CORRECT_DEPOSIT_ANSWER) {
            // Правильный ответ
            selectedOption.classList.add('correct');
            feedback.textContent = '🎉 Отлично! Правильный ответ! Вклад с ежемесячной капитализацией даёт максимальный доход.';
            feedback.classList.add('success');
            depositCompleted = true;
            progressData.deposit.completed = true;
            markStepComplete(STEP_DEPOSIT);
            saveProgress();
            
            setTimeout(() => {
                document.getElementById('goToNextFromDeposit').classList.remove('hidden');
            }, 1000);
        } else {
            // Неправильный ответ
            selectedOption.classList.add('incorrect');
            feedback.textContent = 'Неправильно. Попробуй ещё раз!';
            feedback.classList.add('error');
            depositCompleted = false;
            progressData.deposit.completed = false;
            const nextBtn = document.getElementById('goToNextFromDeposit');
            if (nextBtn) {
                nextBtn.classList.add('hidden');
            }
            saveProgress();
            
            setTimeout(() => {
                selectedOption.classList.remove('incorrect');
            }, 2000);
        }
    }
}