
/* =========================
   1. HTML 요소 가져오기
========================= */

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
   2. 카테고리 설정
========================= */

const categories = {
    "수입": ["월급", "용돈", "이자", "기타 수입"],
    "지출": ["식비", "교통비", "쇼핑", "통신비", "생활비", "기타 지출"]
};


/* =========================
   3. 오늘 날짜 설정
========================= */

function setTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = `${year}-${month}-${day}`;
}


/* =========================
   4. 카테고리 변경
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
   5. localStorage 데이터 관리
========================= */

// 저장된 내역 가져오기
function getTransactions() {
    const savedData = localStorage.getItem("moneyLog");

    try {
        const transactions = savedData ? JSON.parse(savedData) : [];

        return Array.isArray(transactions) ? transactions : [];
    } catch (error) {
        console.error("저장된 내역을 불러오는 중 오류:", error);
        return [];
    }
}


// 내역 저장하기
function saveTransactions(transactions) {
    try {
        localStorage.setItem("moneyLog", JSON.stringify(transactions));
        return true;
    } catch (error) {
        console.error("내역 저장 중 오류:", error);
        alert("내역을 저장하지 못했습니다.");
        return false;
    }
}


/* =========================
   6. 금액 표시 형식
========================= */

function formatMoney(amount) {
    return Number(amount).toLocaleString("ko-KR") + "원";
}


/* =========================
   7. 내역 추가
========================= */

function addTransaction() {
    const date = dateInput.value;
    const type = typeSelect.value;
    const category = categorySelect.value;
    const content = contentInput.value.trim();
    const amount = Number(amountInput.value);

    // 입력값 확인
    if (!date || !content || !amountInput.value || !Number.isFinite(amount) || amount <= 0) {
        alert("날짜, 내용, 금액을 올바르게 입력해 주세요.");
        return;
    }

    // 새로운 내역 만들기
    const newTransaction = {
        id: Date.now() + Math.random(),
        date: date,
        type: type,
        category: category,
        content: content,
        amount: amount
    };

    // 기존 내역에 추가
    const transactions = getTransactions();

    transactions.push(newTransaction);

    // 저장 성공 시 화면 갱신
    if (saveTransactions(transactions)) {
        contentInput.value = "";
        amountInput.value = "";

        renderTransactions();
    }
}


/* =========================
   8. 개별 내역 삭제
========================= */

function deleteTransaction(id) {
    const confirmed = confirm("이 내역을 삭제하시겠습니까?");

    if (!confirmed) {
        return;
    }

    const transactions = getTransactions();

    const updatedTransactions = transactions.filter(function(transaction) {
        return transaction.id !== id;
    });

    if (saveTransactions(updatedTransactions)) {
        renderTransactions();
    }
}


/* =========================
   9. 전체 내역 삭제
========================= */

function deleteAllTransactions() {
    const transactions = getTransactions();

    if (transactions.length === 0) {
        alert("삭제할 내역이 없습니다.");
        return;
    }

    const confirmed = confirm(
        "모든 가계부 내역을 삭제하시겠습니까?\n삭제한 내역은 복구할 수 없습니다."
    );

    if (!confirmed) {
        return;
    }

    if (saveTransactions([])) {
        renderTransactions();

        alert("모든 내역이 삭제되었습니다.");
    }
}


/* =========================
   10. 수입·지출·잔액 계산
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

    // 화면에 금액 표시
    totalIncome.textContent = formatMoney(income);
    totalExpense.textContent = formatMoney(expense);
    balanceElement.textContent = formatMoney(balance);

    // 잔액에 따른 색상 변경
    if (balance < 0) {
        balanceElement.style.color = "#dc2626";
        balanceWarning.hidden = false;
    } else {
        balanceElement.style.color = "#16a34a";
        balanceWarning.hidden = true;
    }
}


/* =========================
   11. 내역 목록 화면 표시
========================= */

function renderTransactions() {
    const transactions = getTransactions();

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


    /* 내역이 없는 경우 */

    if (transactions.length === 0) {
        const emptyMessage = document.createElement("p");

        emptyMessage.className = "empty-message";
        emptyMessage.textContent = "아직 내역이 없어요";

        transactionList.appendChild(emptyMessage);
    }


    /* 내역이 있는 경우 */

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
       12. 내역 건수 및 전체 삭제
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

    // 내역이 없으면 버튼 비활성화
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
   13. 버튼 및 입력 이벤트
========================= */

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
   14. 처음 실행
========================= */

// 오늘 날짜 설정
setTodayDate();

// 기본 카테고리 설정
updateCategories();

// 저장된 내역 불러오기
renderTransactions();
