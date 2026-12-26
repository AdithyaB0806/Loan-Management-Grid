import { useState } from "react";
import loanData from "./data.json";
import "./App.css";
import * as XLSX from "xlsx";
import Forms from "./forms.jsx";

// Normalize JSON keys
const normalizedData = loanData.map(row =>
  Object.fromEntries(
    Object.entries(row).map(([key, value]) => {
      const cleanKey = key.trim();

      const newKey =
        cleanKey.charAt(0).toLowerCase() + cleanKey.slice(1);

      return [newKey, value];
    })
  )
);

function App() {

  const [data, setData] = useState(normalizedData);
  const [showForm, setShowForm] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);
  const [search, setSearch] = useState("");

  // Generate dynamic columns
  const columns = [
    ...new Set(data.flatMap(row => Object.keys(row)))
  ];

  // Format column headings
  const formatHeading = (column) => {
    return column
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, char => char.toUpperCase());
  };

  // Export to Excel
  const exportToExcel = () => {

    const formattedData = data.map(row => ({
      ...row,
      documents: (row.documents ?? []).join(", ")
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

  // Delete loan
  const deleteloan = (loanId) => {

    const confirmed = window.confirm(
      `Are you sure you want to delete ${loanId}?`
    );

    if (!confirmed) return;

    setData(prev =>
      prev.filter(row => row.loanId !== loanId)
    );

    alert(`Loan with ID ${loanId} has been deleted.`);

    closeForm();
  };

  // Delete selected loan
  const onDelete = () => {
    if (editingLoan) {
      deleteloan(editingLoan.loanId);
    }
  };

  // Search functionality
  const filteredData = data.filter(row =>
    Object.values(row).some(value =>
      String(value ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  return (

    <div className="container">

      <h1>Loan Management System</h1>

      {/* Dashboard Cards */}

      <div className="dashboard-cards">

        <div
          className="card card-total_loans"
          onClick={() => setSearch("")}
        >
          <h3>Total Loans</h3>
          <h2>{data.length}</h2>
        </div>

        <div
          className="card card-approved_loans"
          onClick={() => setSearch("Approved")}
        >
          <h3>Approved Loans</h3>
          <h2>
            {data.filter(row => row.status === "Approved").length}
          </h2>
        </div>

        <div
          className="card card-pending_loans"
          onClick={() => setSearch("Pending")}
        >
          <h3>Pending Loans</h3>
          <h2>
            {data.filter(row => row.status === "Pending").length}
          </h2>
        </div>

        <div
          className="card card-rejected_loans"
          onClick={() => setSearch("Rejected")}
        >
          <h3>Rejected Loans</h3>
          <h2>
            {data.filter(row => row.status === "Rejected").length}
          </h2>
        </div>

      </div>

      {/* Add Loan Button */}

      <button
        onClick={() => {
          setEditingLoan(null);
          setShowForm(true);
        }}
        className="add-button"
      >
        + Add Loan
      </button>

      {/* Add and Edit Form */}

      {showForm && (
        <Forms
          onClose={closeForm}
          onAdd={saveLoan}
          editingLoan={editingLoan}
          onDelete={onDelete}
        />
      )}

      {/* Table Container */}

      <div className="table-container">

        <div className="table-header">

          <h2>Loan Data</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button
            onClick={exportToExcel}
            className="excel-button"
          >
            ↓ Download Excel
          </button>

        </div>

        <table>

          {/* Table Headings */}

          <thead>

            <tr>

              {columns.map(column => (
                <th key={column}>
                  {formatHeading(column)}
                </th>
              ))}

              <th>Actions</th>

            </tr>

          </thead>

          {/* Table Records */}

          <tbody>

            {filteredData.map(row => (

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

            {/* No Search Results */}

            {filteredData.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  style={{ textAlign: "center" }}
                >
                  No records found
                </td>
              </tr>
            )}

          </tbody>

        </table>

      </div>

    </div>
  );
}

export default App;