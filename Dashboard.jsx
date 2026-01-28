import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bar, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import "./Dashboard.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

const CATEGORIES = ["Food", "Rent", "Shopping", "Travel", "Bills"];

export default function Dashboard() {
  const navigate = useNavigate();
  const dashboardRef = useRef();

  /* 🔐 PROTECT DASHBOARD */
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) navigate("/");
  }, [navigate]);

  /* LOGOUT (UNCHANGED) */
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  /* DOWNLOAD PDF (UNCHANGED) */
  const handleDownloadPDF = async () => {
    const canvas = await html2canvas(dashboardRef.current, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Finance_${selectedMonth}.pdf`);
  };

  /* ================= MONTH SELECTION ================= */
  const [selectedMonth, setSelectedMonth] = useState("January");

  /* ================= FIXED MONTHLY BUDGET (ONCE) ================= */
  const [monthlyBudget, setMonthlyBudget] = useState({
    Food: "",
    Rent: "",
    Shopping: "",
    Travel: "",
    Bills: "",
  });

  /* ================= MONTH-WISE DATA ================= */
  const [monthlyData, setMonthlyData] = useState({});

  const currentMonthData = monthlyData[selectedMonth] || {
    income: "",
    expenses: { Food: "", Rent: "", Shopping: "", Travel: "", Bills: "" },
    savings: { bank: "", mutual: "", stocks: "", crypto: "" },
  };

  const updateMonthData = (field, value, category) => {
    setMonthlyData((prev) => ({
      ...prev,
      [selectedMonth]: {
        ...currentMonthData,
        [field]: category
          ? { ...currentMonthData[field], [category]: value }
          : value,
      },
    }));
  };

  /* ================= CALCULATIONS ================= */
  const totalExpense = Object.values(currentMonthData.expenses).reduce(
    (a, b) => a + Number(b || 0),
    0
  );

  const totalInvestments = Object.values(currentMonthData.savings).reduce(
    (a, b) => a + Number(b || 0),
    0
  );

  const balance =
    Number(currentMonthData.income || 0) -
    totalExpense -
    totalInvestments;

  /* ================= BUDGET ALERTS (MONTH-WISE) ================= */
  const budgetAlerts = [];

  Object.keys(monthlyData).forEach((month) => {
    CATEGORIES.forEach((cat) => {
      if (
        Number(monthlyData[month]?.expenses?.[cat]) >
        Number(monthlyBudget[cat])
      ) {
        budgetAlerts.push(`${month} → ${cat}`);
      }
    });
  });

  /* ================= CHART DATA ================= */
  const expenseChart = {
    labels: CATEGORIES,
    datasets: [
      {
        label: "Expenses",
        data: CATEGORIES.map(
          (c) => Number(currentMonthData.expenses[c] || 0)
        ),
        backgroundColor: "#7BC5C1",
      },
    ],
  };

  const investmentChart = {
    labels: ["Bank", "Mutual Funds", "Stocks", "Crypto"],
    datasets: [
      {
        data: Object.values(currentMonthData.savings).map((v) =>
          Number(v || 0)
        ),
        backgroundColor: ["#4ade80", "#60a5fa", "#fbbf24", "#f472b6"],
      },
    ],
  };

  return (
    <div className="dashboard" ref={dashboardRef}>
      {/* TOP ACTIONS */}
      <div className="top-actions">
        <button className="download-btn" onClick={handleDownloadPDF}>
          Download PDF
        </button>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <h1>Personal Finance Dashboard</h1>

      {/* MONTH SELECT */}
      <div className="filters">
        <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
          {MONTHS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </div>

      {/* MONTHLY INCOME */}
      <div className="filters">
        <input
          type="number"
          placeholder="Monthly Income"
          value={currentMonthData.income}
          onChange={(e) =>
            updateMonthData("income", e.target.value)
          }
        />
      </div>

      {/* FIXED MONTHLY BUDGET */}
      <h3>Set Monthly Budget (Same for Every Year)</h3>
      <div className="insights">
        {CATEGORIES.map((cat) => (
          <div className="card" key={cat}>
            <h4>{cat}</h4>
            <input
              type="number"
              placeholder="Budget"
              value={monthlyBudget[cat]}
              onChange={(e) =>
                setMonthlyBudget({ ...monthlyBudget, [cat]: e.target.value })
              }
            />
          </div>
        ))}
      </div>

      {/* EXPENSES */}
      <h3>{selectedMonth} Expenses</h3>
      <div className="insights">
        {CATEGORIES.map((cat) => (
          <div className="card" key={cat}>
            <h4>{cat}</h4>
            <input
              type="number"
              placeholder="Expense"
              value={currentMonthData.expenses[cat]}
              onChange={(e) =>
                updateMonthData("expenses", e.target.value, cat)
              }
            />
          </div>
        ))}
      </div>

      {/* SAVINGS & INVESTMENTS */}
      <h3>{selectedMonth} Savings & Investments</h3>
      <div className="insights">
        {Object.keys(currentMonthData.savings).map((k) => (
          <div className="card" key={k}>
            <h4>{k.toUpperCase()}</h4>
            <input
              type="number"
              value={currentMonthData.savings[k]}
              onChange={(e) =>
                updateMonthData("savings", e.target.value, k)
              }
            />
          </div>
        ))}
      </div>

      {/* SUMMARY */}
      <div className="insights">
        <div className="card"><h3>Total Expense</h3><p>₹ {totalExpense}</p></div>
        <div className="card"><h3>Total Investment</h3><p>₹ {totalInvestments}</p></div>
        <div className="card"><h3>Remaining Balance</h3><p>₹ {balance}</p></div>
      </div>

      {/* ALERTS */}
      {budgetAlerts.length > 0 && (
        <div className="card" style={{ background: "rgba(255,0,0,0.2)" }}>
          <h3>⚠ Budget Exceeded</h3>
          <p>{budgetAlerts.join(", ")}</p>
        </div>
      )}

      {/* CHARTS */}
      <div className="charts">
        <div className="chart-card">
          <h3>Expense Breakdown</h3>
          <Bar data={expenseChart} />
        </div>
        <div className="chart-card">
          <h3>Investments</h3>
          <Pie data={investmentChart} />
        </div>
      </div>
    </div>
  );
}
