import { useState, useEffect } from "react";
import loanData from "./data.json";
import "./App.css";
import * as XLSX from "xlsx";
import Forms from "./forms.jsx";
import SpecialView from "./SpecialView.jsx";

// Local storage key
const STORAGE_KEY = "loanManagementData";

// Normalize JSON keys
const normalizedData = loanData.map(row =>
  Object.fromEntries(
    Object.entries(row).map(([key, value]) => {
      const cleanKey = key.trim();

      const newKey =
        cleanKey.charAt(0).toLowerCase() +
        cleanKey.slice(1);

      return [newKey, value];
    })
  )
);

// Retrieve loans from local storage
const readLoans = (fallback = normalizedData) => {
  try {
    const storedData = localStorage.getItem(STORAGE_KEY);

    if (storedData !== null) {
      const parsedData = JSON.parse(storedData);

      if (Array.isArray(parsedData)) {
        return parsedData;
      }
    }
  } catch (error) {
    console.error("Error loading loans:", error);
  }

  return fallback;
};

// Format column headings
const formatHeading = (column) => {
  return column
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, char => char.toUpperCase());
};

// Group records for tree display
const groupBy = (records, column) => {
  const groups = new Map();

  records.forEach(row => {
    const key = row[column] ?? "Unspecified";

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key).push(row);
  });

  return [...groups.entries()];
};

// Open all loans in a separate window
const openAllLoans = () => {
  const url = new URL(window.location.href);

  url.searchParams.delete("loanId");
  url.searchParams.set("view", "allLoans");

  window.open(
    url.toString(),
    "_blank",
    "popup=yes,width=1200,height=800,noopener,noreferrer"
  );
};

function App() {

  // ==================================
  // STATE VARIABLES
  // ==================================

  const [data, setData] = useState(() => readLoans());
  const [showForm, setShowForm] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);
  const [search, setSearch] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Sorting states
  const [sortColumn, setSortColumn] = useState(null);
  const [sortOrder, setSortOrder] = useState("asc");

  // Inline editing states
  const [editingCell, setEditingCell] = useState(null);
  const [editValue, setEditValue] = useState("");

  // Table and tree view
  const [viewMode, setViewMode] = useState("table");

  // Check whether special view is opened
  const specialView = new URLSearchParams(
    window.location.search
  ).get("view");

  // ==================================
  // LOCAL STORAGE
  // ==================================

  useEffect(() => {

    // Synchronize between browser windows
    const syncData = (event) => {
      if (
        event.key === STORAGE_KEY ||
        event.key === null
      ) {
        setData(readLoans());
      }
    };

    window.addEventListener("storage", syncData);

    // Initialize storage on first visit
    try {
      if (localStorage.getItem(STORAGE_KEY) === null) {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(normalizedData)
        );
      }
    } catch (error) {
      console.error("Local storage unavailable:", error);
    }

    return () => {
      window.removeEventListener("storage", syncData);
    };

  }, []);

  // Update React state and local storage
  const updateData = (updater) => {
    const latestData = readLoans(data);

    const updatedData = updater(latestData);

    if (updatedData === null) return false;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedData)
      );

      setData(updatedData);

      return true;

    } catch (error) {
      alert("Unable to save changes to local storage.");
      console.error(error);

      return false;
    }
  };

  // ==================================
  // DYNAMIC COLUMNS
  // ==================================

  const columns = [
    ...new Set(
      [...normalizedData, ...data].flatMap(
        row => Object.keys(row)
      )
    )
  ];

  // ==================================
  // EXCEL EXPORT
  // ==================================

  const exportToExcel = () => {

    const formattedData = data.map(row => ({
      ...row,

      documents: Array.isArray(row.documents)
        ? row.documents.join(", ")
        : row.documents ?? ""
    }));

    const worksheet =
      XLSX.utils.json_to_sheet(formattedData);

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Loans"
    );

    XLSX.writeFile(workbook, "Loan_Data.xlsx");
  };

  // ==================================
  // ADD AND UPDATE LOAN
  // ==================================

  const saveLoan = (newLoan) => {

    const saved = updateData(prev => {

      if (editingLoan) {

        if (
          !prev.some(
            row => row.loanId === editingLoan.loanId
          )
        ) {
          alert("This loan no longer exists");
          return null;
        }

        return prev.map(row =>
          row.loanId === editingLoan.loanId
            ? {
                ...row,
                ...newLoan,
                loanId: editingLoan.loanId
              }
            : row
        );
      }

      if (
        prev.some(row => row.loanId === newLoan.loanId)
      ) {
        alert("Loan ID already exists");
        return null;
      }

      return [...prev, newLoan];
    });

    if (saved) {
      closeForm();
    }
  };

  // Open edit form
  const editLoan = (row) => {
    cancelInlineEdit();
    setEditingLoan(row);
    setShowForm(true);
  };

  // Close form
  const closeForm = () => {
    setShowForm(false);
    setEditingLoan(null);
  };

  // ==================================
  // DELETE LOAN
  // ==================================

  const deleteloan = (loanId) => {

    const confirmed = window.confirm(
      `Are you sure you want to delete ${loanId}?`
    );

    if (!confirmed) return;

    const deleted = updateData(prev =>
      prev.filter(row => row.loanId !== loanId)
    );

    if (!deleted) return;

    cancelInlineEdit();
    closeForm();

    alert(`Loan with ID ${loanId} has been deleted.`);
  };

  const onDelete = () => {
    if (editingLoan) {
      deleteloan(editingLoan.loanId);
    }
  };

  // ==================================
  // SEARCH
  // ==================================

  const handleSearch = (value) => {
    cancelInlineEdit();
    setSearch(value);
    setCurrentPage(1);
  };

  const filteredData = data.filter(row =>
    Object.values(row).some(value =>
      String(value ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  // ==================================
  // SORTING
  // ==================================

  const handleSort = (column) => {
    cancelInlineEdit();

    if (sortColumn === column) {
      setSortOrder(prev =>
        prev === "asc" ? "desc" : "asc"
      );
    } else {
      setSortColumn(column);
      setSortOrder("asc");
    }

    setCurrentPage(1);
  };

  const sortedData = [...filteredData].sort((a, b) => {

    if (!sortColumn) return 0;

    const valueA = a[sortColumn];
    const valueB = b[sortColumn];

    // Missing values remain at the bottom
    if (valueA == null && valueB == null) return 0;
    if (valueA == null) return 1;
    if (valueB == null) return -1;

    // Number sorting
    if (
      typeof valueA === "number" &&
      typeof valueB === "number"
    ) {
      return sortOrder === "asc"
        ? valueA - valueB
        : valueB - valueA;
    }

    // Text and date sorting
    return sortOrder === "asc"
      ? String(valueA).localeCompare(String(valueB))
      : String(valueB).localeCompare(String(valueA));
  });

  // ==================================
  // PAGINATION
  // ==================================

  const totalPages = Math.max(
    1,
    Math.ceil(sortedData.length / rowsPerPage)
  );

  const page = Math.min(currentPage, totalPages);

  const startIndex = (page - 1) * rowsPerPage;

  const endIndex = startIndex + rowsPerPage;

  const paginatedData = sortedData.slice(
    startIndex,
    endIndex
  );

  const changePage = (pageNumber) => {
    cancelInlineEdit();
    setCurrentPage(pageNumber);
  };

  // ==================================
  // INLINE EDITING
  // ==================================

  const startInlineEdit = (row, column) => {

    // Loan ID cannot be changed
    if (column === "loanId") return;

    setEditingCell({
      loanId: row.loanId,
      column: column
    });

    setEditValue(
      Array.isArray(row[column])
        ? row[column].join(", ")
        : String(row[column] ?? "")
    );
  };

  // Cancel inline editing
  const cancelInlineEdit = () => {
    setEditingCell(null);
    setEditValue("");
  };

  // Save inline editing
  const saveInlineEdit = () => {

    if (!editingCell) return;

    const { loanId, column } = editingCell;

    let value = editValue;

    // Numeric field validation
    if (
      ["loanAmount", "interestRate", "tenureMonths"]
        .includes(column)
    ) {
      if (
        String(value).trim() === "" ||
        !Number.isFinite(Number(value)) ||
        Number(value) < 0
      ) {
        alert("Please enter a valid number");
        return;
      }

      value = Number(value);

      if (
        column === "tenureMonths" &&
        !Number.isInteger(value)
      ) {
        alert("Tenure must be a whole number");
        return;
      }
    }

    // Required field validation
    if (
      [
        "borrowerName",
        "loanType",
        "branch",
        "applicationDate"
      ].includes(column)
    ) {
      if (String(value).trim() === "") {
        alert("This field cannot be empty");
        return;
      }
    }

    // Validate loan status
    if (
      column === "status" &&
      !["Approved", "Pending", "Rejected"].includes(value)
    ) {
      alert("Select a valid loan status");
      return;
    }

    // Convert documents into array
    if (column === "documents") {
      value = String(value)
        .split(",")
        .map(doc => doc.trim())
        .filter(Boolean);
    }

    // Optional values
    if (
      ["approvedBy", "approvalDate"].includes(column)
    ) {
      value = String(value).trim() === ""
        ? null
        : value;
    }

    // Update selected cell
    const saved = updateData(prev => {

      if (!prev.some(row => row.loanId === loanId)) {
        alert("This loan no longer exists");
        return null;
      }

      return prev.map(row =>
        row.loanId === loanId
          ? { ...row, [column]: value }
          : row
      );
    });

    if (saved) {
      cancelInlineEdit();
    }
  };

  // Keyboard events
  const handleEditKey = (e) => {

    if (e.key === "Enter") {
      e.preventDefault();
      saveInlineEdit();
    }

    if (e.key === "Escape") {
      cancelInlineEdit();
    }
  };

  // Determine input type
  const getInputType = (column) => {

    if (
      ["loanAmount", "interestRate", "tenureMonths"]
        .includes(column)
    ) {
      return "number";
    }

    if (
      ["applicationDate", "approvalDate"]
        .includes(column)
    ) {
      return "date";
    }

    return "text";
  };

  // ==================================
  // TREE DISPLAY
  // ==================================

  const treeGroups = groupBy(sortedData, "status");

  const changeView = (mode) => {
    cancelInlineEdit();
    setViewMode(mode);
  };

  // ==================================
  // REUSABLE FORM
  // ==================================

  const loanForm = showForm && (
    <Forms
      onClose={closeForm}
      onAdd={saveLoan}
      editingLoan={editingLoan}
      onDelete={onDelete}
    />
  );

  // ==================================
  // SPECIAL VIEW WINDOW
  // ==================================

  if (specialView === "allLoans") {
    return (
      <>
        <SpecialView
          loans={data}
          onEdit={editLoan}
          formatHeading={formatHeading}
        />

        {loanForm}
      </>
    );
  }

  // ==================================
  // MAIN APPLICATION
  // ==================================

  return (

    <div className="container">

      <h1>Loan Management System</h1>

      {/* Dashboard Cards */}

      <div className="dashboard-cards">

        {/* Total Loans Card */}

        <div
          className="card card-total_loans"
          onClick={() => handleSearch("")}
        >

          <div className="card-heading">

            <h3>Total Loans</h3>

            {/* Special View Button */}

            <button
              type="button"
              className="special-view-button"
              title="Open all loans in a new window"
              aria-label="Open all loans in a new window"
              onClick={(e) => {
                e.stopPropagation();
                openAllLoans();
              }}
            >

              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M13 5h6v6" />
                <path d="M19 5l-9 9" />
                <path d="M19 13v6H5V5h6" />
              </svg>

            </button>

          </div>

          <h2>{data.length}</h2>

        </div>

        {/* Approved Loans */}

        <div
          className="card card-approved_loans"
          onClick={() => handleSearch("Approved")}
        >
          <h3>Approved Loans</h3>

          <h2>
            {data.filter(
              row => row.status === "Approved"
            ).length}
          </h2>
        </div>

        {/* Pending Loans */}

        <div
          className="card card-pending_loans"
          onClick={() => handleSearch("Pending")}
        >
          <h3>Pending Loans</h3>

          <h2>
            {data.filter(
              row => row.status === "Pending"
            ).length}
          </h2>
        </div>

        {/* Rejected Loans */}

        <div
          className="card card-rejected_loans"
          onClick={() => handleSearch("Rejected")}
        >
          <h3>Rejected Loans</h3>

          <h2>
            {data.filter(
              row => row.status === "Rejected"
            ).length}
          </h2>
        </div>

      </div>

      {/* Add Loan and View Switch */}

      <div className="grid-toolbar">

        <button
          className="add-button"
          onClick={() => {
            cancelInlineEdit();
            setEditingLoan(null);
            setShowForm(true);
          }}
        >
          + Add Loan
        </button>

        <div className="view-switch">

          <button
            className={
              viewMode === "table"
                ? "active-view"
                : ""
            }
            onClick={() => changeView("table")}
          >
            ▦ Table View
          </button>

          <button
            className={
              viewMode === "tree"
                ? "active-view"
                : ""
            }
            onClick={() => changeView("tree")}
          >
            ⊞ Tree View
          </button>

        </div>

      </div>

      {/* Add and Edit Form */}

      {loanForm}

      {/* Table Container */}

      <div className="table-container">

        {/* Table Toolbar */}

        <div className="table-header">

          <h2>Loan Data</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search..."
            value={search}
            onChange={(e) =>
              handleSearch(e.target.value)
            }
          />

          <button
            onClick={exportToExcel}
            className="excel-button"
          >
            ↓ Download Excel
          </button>

        </div>

        {/* Table View */}

        {viewMode === "table" ? (

          <table>

            <thead>

              <tr>

                {columns.map(column => (

                  <th
                    key={column}
                    aria-sort={
                      sortColumn === column
                        ? sortOrder === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >

                    {formatHeading(column)}

                    {/* Sorting Arrows */}

                    <button
                      type="button"
                      className="sort-button"
                      aria-label={`Sort by ${formatHeading(column)}`}
                      onClick={() => handleSort(column)}
                    >

                      <span
                        className={
                          sortColumn === column &&
                          sortOrder === "asc"
                            ? "active-arrow"
                            : ""
                        }
                      >
                        ▲
                      </span>

                      <span
                        className={
                          sortColumn === column &&
                          sortOrder === "desc"
                            ? "active-arrow"
                            : ""
                        }
                      >
                        ▼
                      </span>

                    </button>

                  </th>

                ))}

                <th>Actions</th>

              </tr>

            </thead>

            <tbody>

              {paginatedData.map(row => (

                <tr key={row.loanId}>

                  {columns.map(column => (

                    <td
                      key={column}
                      className={
                        column === "loanId"
                          ? "readonly-cell"
                          : "editable-cell"
                      }
                    >

                      {/* Inline Editing */}

                      {editingCell?.loanId === row.loanId &&
                       editingCell?.column === column ? (

                        <div className="inline-edit-container">

                          {/* Status Dropdown */}

                          {column === "status" ? (

                            <select
                              className="inline-edit-input"
                              value={editValue}
                              onChange={e =>
                                setEditValue(e.target.value)
                              }
                              onKeyDown={handleEditKey}
                              autoFocus
                            >

                              <option value="Approved">
                                Approved
                              </option>

                              <option value="Pending">
                                Pending
                              </option>

                              <option value="Rejected">
                                Rejected
                              </option>

                            </select>

                          ) : (

                            /* Other Inputs */

                            <input
                              type={getInputType(column)}
                              className="inline-edit-input"
                              value={editValue}
                              min={
                                getInputType(column) === "number"
                                  ? 0
                                  : undefined
                              }
                              step={
                                column === "tenureMonths"
                                  ? "1"
                                  : "any"
                              }
                              onChange={e =>
                                setEditValue(e.target.value)
                              }
                              onKeyDown={handleEditKey}
                              aria-label={`Edit ${formatHeading(column)}`}
                              autoFocus
                            />

                          )}

                          {/* Save Cell */}

                          <button
                            type="button"
                            className="save-cell-button"
                            onClick={saveInlineEdit}
                            title="Save changes"
                          >
                            ✓
                          </button>

                          {/* Cancel Cell */}

                          <button
                            type="button"
                            className="cancel-cell-button"
                            onClick={cancelInlineEdit}
                            title="Cancel editing"
                          >
                            ✕
                          </button>

                        </div>

                      ) : (

                        /* Normal Cell Display */

                        <div className="cell-content">

                          <span>

                            {Array.isArray(row[column])
                              ? row[column].join(", ")
                              : row[column] ?? "-"}

                          </span>

                          {/* Hover Pencil Icon */}

                          {column !== "loanId" && (

                            <button
                              type="button"
                              className="pencil-button"
                              title="Edit cell"
                              aria-label={`Edit ${formatHeading(column)}`}
                              onClick={() =>
                                startInlineEdit(row, column)
                              }
                            >
                              ✎
                            </button>

                          )}

                        </div>

                      )}

                    </td>

                  ))}

                  {/* Row Actions */}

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

              {/* No Records */}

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

        ) : (

          /* ==================================
             TREE VIEW
             ================================== */

          <div className="tree-container">

            <h3>Loan Records</h3>

            <details open>

              <summary className="tree-root">
                All Loans ({sortedData.length})
              </summary>

              <div className="tree-branch">

                {treeGroups.map(([status, statusLoans]) => (

                  <details key={status}>

                    <summary className="tree-status">
                      {status} ({statusLoans.length})
                    </summary>

                    <div className="tree-branch">

                      {groupBy(statusLoans, "loanType")
                        .map(([loanType, typeLoans]) => (

                          <details key={loanType}>

                            <summary className="tree-type">
                              {loanType} ({typeLoans.length})
                            </summary>

                            <div className="tree-branch">

                              {typeLoans.map(row => (

                                <details
                                  key={row.loanId}
                                  className="tree-loan"
                                >

                                  <summary>

                                    {row.loanId} —
                                    {" "}
                                    {row.borrowerName}

                                  </summary>

                                  <div className="tree-loan-details">

                                    {Object.entries(row).map(
                                      ([key, value]) => (

                                        <div
                                          key={key}
                                          className="tree-field"
                                        >

                                          <strong>
                                            {formatHeading(key)}:
                                          </strong>

                                          <span>
                                            {Array.isArray(value)
                                              ? value.join(", ") || "-"
                                              : String(value ?? "-")}
                                          </span>

                                        </div>

                                      )
                                    )}

                                    <button
                                      className="edit-button"
                                      onClick={() => editLoan(row)}
                                    >
                                      Edit Loan
                                    </button>

                                  </div>

                                </details>

                              ))}

                            </div>

                          </details>

                        ))}

                    </div>

                  </details>

                ))}

              </div>

            </details>

            {sortedData.length === 0 && (
              <p>No records found</p>
            )}

          </div>

        )}

      </div>

      {/* Pagination Only for Table View */}

      {viewMode === "table" && (

        <div className="pagination">

          {/* Rows Per Page */}

          <div className="rows-per-page">

            <label htmlFor="rowsPerPage">
              Rows per page:
            </label>

            <select
              id="rowsPerPage"
              value={rowsPerPage}
              onChange={e => {
                cancelInlineEdit();
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={30}>30</option>
            </select>

          </div>

          {/* Record Information */}

          <div className="page-info">

            Showing {filteredData.length === 0
              ? 0
              : startIndex + 1}

            {" - "}

            {Math.min(endIndex, filteredData.length)}

            {" of "}

            {filteredData.length} records

          </div>

          {/* Page Navigation */}

          <div className="page-buttons">

            <button
              disabled={page === 1}
              onClick={() => changePage(page - 1)}
            >
              Previous
            </button>

            {Array.from(
              { length: totalPages },
              (_, index) => (

                <button
                  key={index}
                  className={
                    page === index + 1
                      ? "active-page"
                      : ""
                  }
                  onClick={() => changePage(index + 1)}
                >
                  {index + 1}
                </button>

              )
            )}

            <button
              disabled={page >= totalPages}
              onClick={() => changePage(page + 1)}
            >
              Next
            </button>

          </div>

        </div>

      )}

    </div>

  );
}

export default App;