import { useState } from "react";
import loanData from "./data.json";
import "./App.css";
import * as XLSX from "xlsx";
import Forms from "./forms.jsx";

function App() {

  const [data, setData] = useState(loanData);
  const [showForm, setShowForm] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);

  const columns = [
    ...new Set(data.flatMap(row => Object.keys(row)))
  ];

  // Export to Excel
  const exportToExcel = () => {

    const formattedData = data.map(row => ({
      ...row,
      documents: row.documents.join(", ")
    }));

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Loans");
    XLSX.writeFile(workbook, "Loan_Data.xlsx");
  };

  // Add or update loan
  const saveLoan = (newLoan) => {

    if (editingLoan) {

      setData(prev =>
        prev.map(row =>
          row.loanId === editingLoan.loanId ? newLoan : row
        )
      );

    } else {

      if (data.some(row => row.loanId === newLoan.loanId)) {
        alert("Loan ID already exists");
        return;
      }

      setData(prev => [...prev, newLoan]);
    }

    closeForm();
  };

  // Open edit form
  const editLoan = (row) => {
    setEditingLoan(row);
    setShowForm(true);
  };

  // Close form
  const closeForm = () => {
    setShowForm(false);
    setEditingLoan(null);
  };

  return (
    <div className="container">

      <h1>Loan Management System</h1>

      <div className="card">
        <h3>Total Loans</h3>
        <h2>{data.length}</h2>
      </div>

      <button
        onClick={() => {
          setEditingLoan(null);
          setShowForm(true);
        }}
        className="add-button"
      >
        + Add Loan
      </button>

      {showForm && (
        <Forms
          onClose={closeForm}
          onAdd={saveLoan}
          editingLoan={editingLoan}
        />
      )}

      <div className="table-container">

        <div className="table-header">
          <h2>Loan Data</h2>

          <button
            onClick={exportToExcel}
            className="excel-button"
          >
            ↓ Download Excel
          </button>
        </div>

        <table>

          <thead>
            <tr>
              {columns.map(column => (
                <th key={column}>{column}</th>
              ))}

              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {data.map(row => (
              <tr key={row.loanId}>

                {columns.map(column => (
                  <td key={column}>
                    {Array.isArray(row[column])
                      ? row[column].join(", ")
                      : row[column] ?? "-"}
                  </td>
                ))}

                <td>
                  <button
                    className="edit-button"
                    onClick={() => editLoan(row)}
                  >
                    Edit
                  </button>
                </td>

              </tr>
            ))}
          </tbody>

        </table>

      </div>
    </div>
  );
}

export default App;