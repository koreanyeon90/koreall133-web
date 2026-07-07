(function () {
    "use strict";

    const config = window.C17_GRAMMAR_PAGE;

    if (!config) {
        return;
    }

    const page = document.getElementById("page");
    const viToggle = document.getElementById("viToggle");
    const tabLearn = document.getElementById("tabLearn");
    const tabPractice = document.getElementById("tabPractice");
    const learnPanel = document.getElementById("learnPanel");
    const practicePanel = document.getElementById("practicePanel");
    const quizTitle = document.getElementById("quizTitle");
    const quizCount = document.getElementById("quizCount");
    const progressBar = document.getElementById("progressBar");
    const promptEl = document.getElementById("prompt");
    const hintEl = document.getElementById("hint");
    const choicesEl = document.getElementById("choices");
    const feedbackEl = document.getElementById("feedback");
    const nextBtn = document.getElementById("nextBtn");
    const resetBtn = document.getElementById("resetBtn");
    const resultCard = document.getElementById("resultCard");
    const storageKey = "koreall133:c17:" + window.location.pathname.replace(/[^a-zA-Z0-9가-힣]+/g, ":") + ":quiz";

    function loadProgress() {
        try {
            const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
            if (!saved || typeof saved !== "object") return null;
            return {
                index: Math.min(Math.max(Number(saved.index) || 0, 0), config.quiz.length - 1),
                score: Math.min(Math.max(Number(saved.score) || 0, 0), config.quiz.length),
                started: saved.started === true,
                complete: saved.complete === true
            };
        } catch (error) {
            return null;
        }
    }

    const savedProgress = loadProgress();
    const state = {
        index: savedProgress ? savedProgress.index : 0,
        score: savedProgress ? savedProgress.score : 0,
        answered: false,
        started: savedProgress ? savedProgress.started : false,
        complete: savedProgress ? savedProgress.complete : false
    };

    function saveProgress() {
        try {
            localStorage.setItem(storageKey, JSON.stringify({
                index: state.index,
                score: state.score,
                started: state.started,
                complete: state.complete
            }));
        } catch (error) {
            // 저장이 막혀도 학습 활동은 계속 진행합니다.
        }
    }

    function clearProgress() {
        try {
            localStorage.removeItem(storageKey);
        } catch (error) {
            // 저장소를 지우지 못해도 화면은 초기화합니다.
        }
    }

    function setTranslationVisible(isVisible) {
        page.classList.toggle("vi-on", isVisible);
        viToggle.setAttribute("aria-pressed", String(isVisible));
        viToggle.innerHTML = '<i class="fa-solid fa-language"></i> ' + (isVisible ? "베트남어 도움 열림" : "베트남어 도움 닫힘");
    }

    function showTab(name) {
        const isLearn = name === "learn";
        learnPanel.hidden = !isLearn;
        practicePanel.hidden = isLearn;
        tabLearn.classList.toggle("active", isLearn);
        tabPractice.classList.toggle("active", !isLearn);

        if (!isLearn) {
            if (!state.started) {
                state.started = true;
                saveProgress();
            }
            if (state.complete) {
                renderSummary();
                return;
            }
            renderQuestion();
        }
    }

    function setFeedback(kind, html) {
        feedbackEl.className = "feedback show " + kind;
        feedbackEl.innerHTML = html;
    }

    function clearFeedback() {
        feedbackEl.className = "feedback";
        feedbackEl.textContent = "";
    }

    function renderQuestion() {
        state.complete = false;
        const item = config.quiz[state.index];
        state.answered = false;

        quizTitle.textContent = config.quizTitle || "빠른 확인";
        quizCount.textContent = (state.index + 1) + " / " + config.quiz.length;
        progressBar.style.width = ((state.index / config.quiz.length) * 100) + "%";
        promptEl.textContent = item.prompt;
        hintEl.textContent = item.hint || "";
        choicesEl.innerHTML = "";
        clearFeedback();
        nextBtn.disabled = true;
        nextBtn.innerHTML = state.index === config.quiz.length - 1
            ? '결과 보기 <i class="fa-solid fa-check"></i>'
            : '다음 <i class="fa-solid fa-arrow-right"></i>';
        resultCard.classList.remove("show");

        item.choices.forEach(function (choice, choiceIndex) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "choice";
            button.textContent = choice;
            button.addEventListener("click", function () {
                handleChoice(choiceIndex);
            });
            choicesEl.appendChild(button);
        });
    }

    function handleChoice(choiceIndex) {
        if (state.answered) {
            return;
        }

        const item = config.quiz[state.index];
        const buttons = Array.from(choicesEl.querySelectorAll("button"));
        const isCorrect = choiceIndex === item.answer;

        state.answered = true;
        if (isCorrect) {
            state.score += 1;
        }

        buttons.forEach(function (button, index) {
            button.disabled = true;
            if (index === item.answer) {
                button.classList.add("correct");
            } else if (index === choiceIndex) {
                button.classList.add("wrong");
            } else {
                button.classList.add("dimmed");
            }
        });

        setFeedback(
            isCorrect ? "ok" : "bad",
            '<strong>' + (isCorrect ? "정답!" : "다시 확인!") + "</strong> " + item.feedback
        );
        nextBtn.disabled = false;
        progressBar.style.width = (((state.index + 1) / config.quiz.length) * 100) + "%";
    }

    function renderSummary() {
        state.started = true;
        state.complete = true;
        saveProgress();
        const percent = Math.round((state.score / config.quiz.length) * 100);
        quizCount.textContent = "완료";
        progressBar.style.width = "100%";
        promptEl.textContent = "연습 완료";
        hintEl.textContent = config.summaryHint || "예문을 다시 보면서 틀린 유형을 확인해 보세요.";
        choicesEl.innerHTML = "";
        clearFeedback();
        nextBtn.disabled = true;
        resultCard.classList.add("show");
        resultCard.innerHTML = ""
            + "<h2>" + state.score + " / " + config.quiz.length + "</h2>"
            + "<p>정답률 " + percent + "%입니다. " + (config.summary || "") + "</p>";
    }

    viToggle.addEventListener("click", function () {
        setTranslationVisible(viToggle.getAttribute("aria-pressed") !== "true");
    });

    tabLearn.addEventListener("click", function () {
        showTab("learn");
    });

    tabPractice.addEventListener("click", function () {
        showTab("practice");
    });

    nextBtn.addEventListener("click", function () {
        if (state.index === config.quiz.length - 1) {
            renderSummary();
            return;
        }
        state.index += 1;
        state.complete = false;
        saveProgress();
        renderQuestion();
    });

    resetBtn.addEventListener("click", function () {
        state.index = 0;
        state.score = 0;
        state.started = true;
        state.complete = false;
        clearProgress();
        renderQuestion();
    });

    setTranslationVisible(false);
    if (state.started) {
        showTab("practice");
    }
})();
