/* =========================
   1. Supabase 설정
========================= */

// Supabase 프로젝트 URL을 입력하세요.
const SUPABASE_URL = "https://xenczpbeqxnwvkcupyxq.supabase.co";

// Supabase Publishable key를 입력하세요.
const SUPABASE_KEY = "sb_publishable_i-oyBtG-M4CzhMzVbQcgbA_yR0OrmPo";

// Supabase 클라이언트 생성
const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


/* =========================
   2. HTML 요소 가져오기
========================= */

// 로그인 화면
const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");

const loginTab = document.getElementById("login-tab");
const signupTab = document.getElementById("signup-tab");

const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authButton = document.getElementById("auth-button");
const authMessage = document.getElementById("auth-message");

const logoutButton = document.getElementById("logout-button");
const userEmail = document.getElementById("user-email");

// 가계부 요소
const dateInput = document.getElementById("date");
const typeSelect = document.getElementById("type");
const categorySelect = document.getElementById("category");
const contentInput = document.getElementById("content");
const amountInput = document.getElementById("amount");
const addButton = document.getElementById("add-button");
const transactionList = document.getElementById("transaction-list");

const totalIncome = document.getElementById("total-income");
const totalExpense = document.getElementById("total-expense");
const balanceElement = document.getElementById("balance");
const balanceWarning = document.getElementById("balance-warning");


/* =========================
   3. 로그인 상태 변수
========================= */

let authMode = "login";
let currentUser = null;


/* =========================
   4. 화면 전환
========================= */

// 로그인 화면 표시
function showAuthScreen() {
    authSection.hidden = false;
    appSection.hidden = true;
}

// 가계부 화면 표시
function showAppScreen(user) {
    authSection.hidden = true;
    appSection.hidden = false;

    userEmail.textContent = user.email || "";
}


/* =========================
   5. 로그인 / 회원가입 모드
========================= */

function setLoginMode() {
    authMode = "login";

    loginTab.classList.add("active");
    signupTab.classList.remove("active");

    authButton.textContent = "로그인";
    authPassword.autocomplete = "current-password";

    authMessage.textContent = "";
    authMessage.className = "";
}

function setSignupMode() {
    authMode = "signup";

    signupTab.classList.add("active");
    loginTab.classList.remove("active");

    authButton.textContent = "회원가입";
    authPassword.autocomplete = "new-password";

    authMessage.textContent = "";
    authMessage.className = "";
}


/* =========================
   6. 인증 메시지 표시
========================= */

function showAuthMessage(message, type = "error") {
    authMessage.textContent = message;
    authMessage.className = type;
}


/* =========================
   7. 회원가입
========================= */

async function signUp() {
    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || !password) {
        showAuthMessage("이메일과 비밀번호를 입력해 주세요.");
        return;
    }

    if (password.length < 6) {
        showAuthMessage("비밀번호는 6자 이상 입력해 주세요.");
        return;
    }

    authButton.disabled = true;

    showAuthMessage(
        "회원가입을 진행하고 있습니다.",
        "success"
    );

    try {
        const { data, error } = await db.auth.signUp({
            email: email,
            password: password
        });

        if (error) {
            throw error;
        }

        if (data.user && !data.session) {
            showAuthMessage(
                "회원가입이 완료되었습니다. 이메일을 확인하고 인증해 주세요.",
                "success"
            );
        } else if (data.session) {
            showAuthMessage(
                "회원가입이 완료되었습니다.",
                "success"
            );
        }

    } catch (error) {
        console.error("회원가입 오류:", error);

        showAuthMessage(
            "회원가입 실패: " + error.message
        );

    } finally {
        authButton.disabled = false;
    }
}


/* =========================
   8. 로그인
========================= */

async function signIn() {
    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || !password) {
        showAuthMessage("이메일과 비밀번호를 입력해 주세요.");
        return;
    }

    authButton.disabled = true;

    showAuthMessage(
        "로그인하고 있습니다.",
        "success"
    );

    try {
        const { data, error } = await db.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            throw error;
        }

        currentUser = data.user;

        showAppScreen(currentUser);

        // 로그인한 사용자의 Supabase 내역 조회
        await loadTransactions();

    } catch (error) {
        console.error("로그인 오류:", error);

        showAuthMessage(
            "로그인 실패: " + error.message
        );

    } finally {
        authButton.disabled = false;
    }
}


/* =========================
   9. 로그아웃
========================= */

async function signOut() {
    logoutButton.disabled = true;

    try {
        const { error } = await db.auth.signOut();

        if (error) {
            throw error;
        }

        currentUser = null;

        showAuthScreen();

        // 로그아웃하면 화면의 내역을 비웁니다.
        clearTransactions();

    } catch (error) {
        console.error("로그아웃 오류:", error);

        alert("로그아웃 오류: " + error.message);

    } finally {
        logoutButton.disabled = false;
    }
}


/* =========================
   10. 로그인 상태 확인
========================= */

async function checkLogin() {
    showAuthScreen();

    try {
        const { data, error } = await db.auth.getSession();

        if (error) {
            throw error;
        }

        const session = data.session;

        if (session) {
            currentUser = session.user;

            showAppScreen(currentUser);

            // 저장된 로그인 상태라면 내역 조회
            await loadTransactions();
        }

    } catch (error) {
        console.error("로그인 상태 확인 오류:", error);

        alert("로그인 상태 확인 오류: " + error.message);
    }
}


/* =========================
   11. 로그인 상태 변경 감지
========================= */

db.auth.onAuthStateChange(function(event, session) {

    if (session) {
        currentUser = session.user;

        showAppScreen(currentUser);

    } else {
        currentUser = null;

        showAuthScreen();

        // 로그아웃 시 화면의 내역 초기화
        clearTransactions();
    }

});


/* =========================
   12. 카테고리 설정
========================= */

const categories = {
    "수입": ["월급", "용돈", "이자", "기타 수입"],
    "지출": ["식비", "교통비", "쇼핑", "통신비", "생활비", "기타 지출"]
};


/* =========================
   13. 오늘 날짜 설정
========================= */

function setTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = `${year}-${month}-${day}`;
}


/* =========================
   14. 카테고리 변경
========================= */

function updateCategories() {
    const selectedType = typeSelect.value;

    categorySelect.innerHTML = "";

    categories[selectedType].forEach(function(category) {
        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        categorySelect.appendChild(option);
    });
}


/* =========================
   15. Supabase 내역 조회
========================= */

// 로그인한 사용자의 내역만 조회합니다.
async function loadTransactions() {

    if (!currentUser) {
        clearTransactions();
        return;
    }

    // 조회하는 동안 로딩 문구만 표시합니다.
    transactionList.innerHTML = `
        <p class="loading-message">⏳ 불러오는 중...</p>
    `;

    try {
        const { data, error } = await db
            .from("transactions")
            .select("id, user_id, date, type, category, description, amount")
            .eq("user_id", currentUser.id)
            .order("date", { ascending: false });

        if (error) {
            throw error;
        }

        // Supabase의 description을 기존 content로 변환합니다.
        const transactions = data.map(function(item) {
            return {
                id: item.id,
                date: item.date,
                type: item.type,
                category: item.category,
                content: item.description,
                amount: item.amount
            };
        });

        // 조회가 끝나면 목록을 표시합니다.
        // 내역이 없으면 renderTransactions에서 빈 목록 문구를 표시합니다.
        renderTransactions(transactions);

    } catch (error) {
        console.error("내역 조회 오류:", error);

        // 오류가 발생해도 로딩 문구가 남지 않도록 초기화합니다.
        transactionList.innerHTML = "";

        alert("내역 조회 오류: " + error.message);
    }
}


/* =========================
   16. 화면 내역 초기화
========================= */

// 로그아웃 시 화면에 표시된 내역을 비웁니다.
function clearTransactions() {

    transactionList.innerHTML = `
        <p class="empty-message">아직 내역이 없어요</p>
    `;

    totalIncome.textContent = "0원";
    totalExpense.textContent = "0원";
    balanceElement.textContent = "0원";

    balanceElement.style.color = "#16a34a";

    balanceWarning.hidden = true;
}


/* =========================
   17. 금액 표시 형식
========================= */

function formatMoney(amount) {
    return Number(amount).toLocaleString("ko-KR") + "원";
}


/* =========================
   18. Supabase 내역 추가
========================= */

async function addTransaction() {

    if (!currentUser) {
        alert("로그인 후 이용해 주세요.");
        return;
    }

    const date = dateInput.value;
    const type = typeSelect.value;
    const category = categorySelect.value;

    // 기존 content 입력값을 description에 저장합니다.
    const content = contentInput.value.trim();

    const amount = Number(amountInput.value);

    // 입력값 확인
    if (
        !date ||
        !content ||
        !amountInput.value ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        alert("날짜, 내용, 금액을 올바르게 입력해 주세요.");
        return;
    }

    // 저장 중에는 버튼을 잠그고 문구를 변경합니다.
    const originalAddButtonText = addButton.textContent;
    addButton.disabled = true;
    addButton.textContent = "저장 중...";

    try {

        // Supabase transactions 테이블에 추가합니다.
        const { error } = await db
            .from("transactions")
            .insert({
                user_id: currentUser.id,
                date: date,
                type: type,
                category: category,
                description: content,
                amount: amount
            });

        if (error) {
            throw error;
        }

        // 입력창 비우기
        contentInput.value = "";
        amountInput.value = "";

        // 추가 후 Supabase에서 목록을 다시 불러옵니다.
        await loadTransactions();

    } catch (error) {
        console.error("내역 추가 오류:", error);

        alert("내역 추가 오류: " + error.message);

    } finally {
        // 저장 성공 또는 실패와 관계없이 버튼을 원래 상태로 복구합니다.
        addButton.disabled = false;
        addButton.textContent = originalAddButtonText;
    }
}


/* =========================
   19. 개별 내역 삭제
========================= */

// Supabase에서 해당 내역을 삭제합니다.
async function deleteTransaction(id) {
    if (!currentUser) {
        alert("로그인 후 이용해 주세요.");
        return;
    }

    const confirmed = confirm("이 내역을 삭제하시겠습니까?");
    if (!confirmed) {
        return;
    }

    try {
        const { error } = await db
            .from("transactions")
            .delete()
            .eq("id", id)
            .eq("user_id", currentUser.id);

        if (error) {
            throw error;
        }

        // 삭제 후 Supabase에서 목록을 다시 불러옵니다.
        await loadTransactions();

    } catch (error) {
        console.error("내역 삭제 오류:", error);
        alert("내역 삭제 오류: " + error.message);
    }
}


/* =========================
   20. 전체 내역 삭제
========================= */

// 로그인한 사용자의 내역만 Supabase에서 삭제합니다.
async function deleteAllTransactions() {
    if (!currentUser) {
        alert("로그인 후 이용해 주세요.");
        return;
    }

    const confirmed = confirm(
        "모든 가계부 내역을 삭제하시겠습니까?\n삭제한 내역은 복구할 수 없습니다."
    );

    if (!confirmed) {
        return;
    }

    try {
        const { error } = await db
            .from("transactions")
            .delete()
            .eq("user_id", currentUser.id);

        if (error) {
            throw error;
        }

        // 삭제 후 Supabase에서 목록을 다시 불러옵니다.
        await loadTransactions();

        alert("모든 내역이 삭제되었습니다.");

    } catch (error) {
        console.error("전체 내역 삭제 오류:", error);
        alert("전체 내역 삭제 오류: " + error.message);
    }
}


/* =========================
   21. 기존 localStorage 함수
========================= */

// 삭제 기능에서 사용하는 기존 localStorage 함수입니다.
// 추가 및 목록 조회에서는 사용하지 않습니다.

function getTransactions() {
    const savedData = localStorage.getItem("moneyLog");

    try {
        const transactions = savedData
            ? JSON.parse(savedData)
            : [];

        return Array.isArray(transactions) ? transactions : [];

    } catch (error) {
        console.error("저장된 내역을 불러오는 중 오류:", error);

        return [];
    }
}

function saveTransactions(transactions) {
    try {
        localStorage.setItem(
            "moneyLog",
            JSON.stringify(transactions)
        );

        return true;

    } catch (error) {
        console.error("내역 저장 중 오류:", error);

        alert("내역을 저장하지 못했습니다.");

        return false;
    }
}


/* =========================
   22. 수입·지출·잔액 계산
========================= */

function updateSummary(transactions) {

    let income = 0;
    let expense = 0;

    transactions.forEach(function(transaction) {

        if (transaction.type === "수입") {
            income += Number(transaction.amount);

        } else if (transaction.type === "지출") {
            expense += Number(transaction.amount);
        }

    });

    const balance = income - expense;

    totalIncome.textContent = formatMoney(income);
    totalExpense.textContent = formatMoney(expense);
    balanceElement.textContent = formatMoney(balance);

    if (balance < 0) {
        balanceElement.style.color = "#dc2626";
        balanceWarning.hidden = false;

    } else {
        balanceElement.style.color = "#16a34a";
        balanceWarning.hidden = true;
    }
}


/* =========================
   23. 내역 목록 화면 표시
========================= */

// Supabase에서 전달받은 내역을 화면에 표시합니다.
function renderTransactions(transactions) {

    if (!currentUser) {
        return;
    }

    // 기존 목록 비우기
    transactionList.innerHTML = "";

    // 수입·지출 건수 계산
    const incomeCount = transactions.filter(
        item => item.type === "수입"
    ).length;

    const expenseCount = transactions.filter(
        item => item.type === "지출"
    ).length;

    const totalCount = transactions.length;


    // 내역이 없는 경우
    if (transactions.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.className = "empty-message";
        emptyMessage.textContent = "아직 내역이 없어요";

        transactionList.appendChild(emptyMessage);
    }


    // 내역이 있는 경우
    else {

        // 날짜 기준 최신순 정렬
        const sortedTransactions = [...transactions].sort(
            function(a, b) {
                return b.date.localeCompare(a.date);
            }
        );

        // 테이블 생성
        const table = document.createElement("table");

        table.className = "transaction-table";

        table.innerHTML = `
            <thead>
                <tr>
                    <th>날짜</th>
                    <th>구분</th>
                    <th>내용</th>
                    <th>금액</th>
                    <th>삭제</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector("tbody");


        // 각각의 내역 표시
        sortedTransactions.forEach(function(transaction) {

            const row = document.createElement("tr");

            // 날짜
            const dateCell = document.createElement("td");

            dateCell.textContent = transaction.date;


            // 수입·지출 구분
            const typeCell = document.createElement("td");

            typeCell.textContent = transaction.type;

            typeCell.className =
                transaction.type === "수입" ? "income" : "expense";


            // 내용
            const contentCell = document.createElement("td");

            contentCell.textContent =
                `${transaction.category} / ${transaction.content}`;


            // 금액
            const amountCell = document.createElement("td");

            amountCell.textContent = formatMoney(transaction.amount);

            amountCell.className =
                transaction.type === "수입" ? "income" : "expense";


            // 개별 삭제 버튼
            const deleteCell = document.createElement("td");

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.textContent = "삭제";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", function() {
                deleteTransaction(transaction.id);
            });

            deleteCell.appendChild(deleteButton);


            // 행에 셀 추가
            row.appendChild(dateCell);
            row.appendChild(typeCell);
            row.appendChild(contentCell);
            row.appendChild(amountCell);
            row.appendChild(deleteCell);

            tbody.appendChild(row);

        });

        transactionList.appendChild(table);
    }


    /* =========================
       24. 내역 건수 및 전체 삭제
    ========================= */

    // 하단 영역 생성
    const footer = document.createElement("div");

    footer.className = "transaction-footer";


    // 내역 건수 표시
    const countMessage = document.createElement("p");

    countMessage.className = "transaction-count";

    countMessage.textContent =
        `내역 총 ${totalCount}건 - 수입 ${incomeCount}건, 지출 ${expenseCount}건`;

    footer.appendChild(countMessage);


    // 전체 삭제 버튼 생성
    const deleteAllButton = document.createElement("button");

    deleteAllButton.type = "button";
    deleteAllButton.className = "delete-all-button";
    deleteAllButton.textContent = "전체 삭제";

    deleteAllButton.disabled = totalCount === 0;

    deleteAllButton.addEventListener("click", function() {
        deleteAllTransactions();
    });

    footer.appendChild(deleteAllButton);


    // 목록 맨 아래에 추가
    transactionList.appendChild(footer);

    // 수입·지출·잔액 갱신
    updateSummary(transactions);
}


/* =========================
   25. 버튼 및 입력 이벤트
========================= */

// 로그인 / 회원가입 화면 전환
loginTab.addEventListener("click", setLoginMode);
signupTab.addEventListener("click", setSignupMode);


// 로그인 또는 회원가입 실행
authButton.addEventListener("click", function() {

    if (authMode === "login") {
        signIn();

    } else {
        signUp();
    }

});


// Enter 키로 로그인 또는 회원가입
authPassword.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        authButton.click();
    }

});


// 로그아웃
logoutButton.addEventListener("click", signOut);


// 수입·지출 선택 시 카테고리 변경
typeSelect.addEventListener("change", updateCategories);


// 추가 버튼 클릭
addButton.addEventListener("click", addTransaction);


// Enter 키로 내역 추가
contentInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        addTransaction();
    }

});

amountInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        addTransaction();
    }

});


/* =========================
   26. 처음 실행
========================= */

// 오늘 날짜 설정
setTodayDate();

// 기본 카테고리 설정
updateCategories();

// 로그인 상태 확인
checkLogin();