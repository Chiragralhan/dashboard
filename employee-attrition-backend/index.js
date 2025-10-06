
import express from "express";
import cors from "cors";
import XLSX from "xlsx";

const app = express();
app.use(cors());

// Load Excel file
const workbook = XLSX.readFile("DATA.xlsx");
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];
const jsonData = XLSX.utils.sheet_to_json(sheet);

// 🆕 NEW: Get program/department data for EmployeeCountChart
app.get("/api/program-data", (req, res) => {
  const programStats = {};
  
  jsonData.forEach(emp => {
    const program = emp.Department || emp.Program || "Unknown";
    if (!programStats[program]) {
      programStats[program] = {
        employees: 0,
        attritionCount: 0
      };
    }
    programStats[program].employees++;
    if (emp.Attrition === "Yes") {
      programStats[program].attritionCount++;
    }
  });

  // Convert to frontend format
  const result = Object.entries(programStats).map(([name, stats]) => ({
    name,
    employees: stats.employees,
    attritionRate: Math.round((stats.attritionCount / stats.employees) * 100)
  }));

  res.json(result);
});

// 🆕 NEW: Get attrition trend data for AttritionTrendChart
app.get("/api/attrition-trend", (req, res) => {
  const monthlyData = {};
  
  jsonData.forEach(emp => {
    if (emp.Attrition === "Yes" && emp.ExitMonth) {
      const month = emp.ExitMonth;
      monthlyData[month] = (monthlyData[month] || 0) + 1;
    }
  });

  // Convert to frontend format
  const result = [ 
    { month: 'Jan', attrition: monthlyData.January || monthlyData.Jan || 0, hires: 0 },
    { month: 'Feb', attrition: monthlyData.February || monthlyData.Feb || 0, hires: 0 },
    { month: 'Mar', attrition: monthlyData.March || monthlyData.Mar || 0, hires: 0 },
    { month: 'Apr', attrition: monthlyData.April || monthlyData.Apr || 0, hires: 0 },
    { month: 'May', attrition: monthlyData.May || 0, hires: 0 },
    { month: 'Jun', attrition: monthlyData.June || monthlyData.Jun || 0, hires: 0 }
    // Add more months as needed
  ];

  res.json(result);
});

// 🆕 NEW: Get resignation reasons for ResignationReasonsChart
app.get("/api/resignation-reasons", (req, res) => {
  const reasonsCount = {};
  
  jsonData.forEach(emp => {
    if (emp.Attrition === "Yes" && emp.ReasonForLeaving) {
      const reason = emp.ReasonForLeaving;
      reasonsCount[reason] = (reasonsCount[reason] || 0) + 1;
    }
  });

  const total = Object.values(reasonsCount).reduce((sum, count) => sum + count, 0);
  
  // Convert to frontend format with colors
  const result = Object.entries(reasonsCount).map(([name, value], index) => {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#6b7280'];
    return {
      name,
      value: Math.round((value / total) * 100),
      color: colors[index % colors.length]
    };
  });

  res.json(result);
});

// 🆕 NEW: Get high-risk departments
app.get("/api/high-risk-departments", (req, res) => {
  const departmentStats = {};
  
  jsonData.forEach(emp => {
    const dept = emp.Department || "Unknown";
    if (!departmentStats[dept]) {
      departmentStats[dept] = {
        total: 0,
        attrition: 0
      };
    }
    departmentStats[dept].total++;
    if (emp.Attrition === "Yes") {
      departmentStats[dept].attrition++;
    }
  });

  const result = Object.entries(departmentStats)
    .map(([name, stats]) => ({
      name,
      attritionRate: Math.round((stats.attrition / stats.total) * 100),
      employeeCount: stats.total
    }))
    .sort((a, b) => b.attritionRate - a.attritionRate)
    .slice(0, 10); // Top 10 high risk

  res.json(result);
});

// 🆕 NEW: Get dashboard metrics
app.get("/api/dashboard-metrics", (req, res) => {
  const totalEmployees = jsonData.length;
  const femaleEmployees = jsonData.filter(emp => emp.Gender?.toLowerCase() === "female").length;
  const maleEmployees = jsonData.filter(emp => emp.Gender?.toLowerCase() === "male").length;
  
  const attritionData = jsonData.filter(emp => emp.Attrition === "Yes");
  const avgAttrition = Math.round((attritionData.length / totalEmployees) * 100);

  res.json({
    totalEmployees,
    femaleEmployees,
    maleEmployees,
    avgAttrition
  });
});

// Keep your existing endpoints...
app.get("/", (req, res) => {
  res.send("Employee Attrition Backend Running 🚀");
});

app.get("/api/data", (req, res) => {
  res.json(jsonData);
});

// ... other existing endpoints

const PORT = 5000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));