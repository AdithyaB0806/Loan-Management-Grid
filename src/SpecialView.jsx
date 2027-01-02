import { useState } from "react";

function SpecialView({ loans, onEdit, formatHeading }) {

  const [search, setSearch] = useState("");

  // Search all loan records
  const filteredLoans = loans.filter(row =>
    Object.values(row).some(value =>
      String(value ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  // Main grid URL
  const gridUrl = new URL(window.location.href);

  gridUrl.searchParams.delete("view");
  gridUrl.searchParams.delete("loanId");

  return (

    <div className="special-page">

      {/* Special View Header */}

      <div className="special-header">

        <div>

          <h1>All Loan Records</h1>

          <p>Total Loans: {loans.length}</p>

        </div>

        <button
          className="close-view-button"
          onClick={() => window.close()}
        >
          Close Window
        </button>

      </div>

      {/* Search */}

      <div className="special-search">

        <input
          type="search"
          placeholder="Search loan records..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <span>
          Showing {filteredLoans.length} loans
        </span>

      </div>

      {/* Display All Loans */}

      <div className="special-loans">

        {filteredLoans.map(row => (

          <details
            key={row.loanId}
            className="special-details"
          >

            {/* Expandable Loan Header */}

            <summary className="special-loan-summary">

              <span>

                {row.loanId} — {row.borrowerName}

              </span>

              <span
                className={
                  `loan-status ${String(row.status).toLowerCase()}`
                }
              >

                {row.status ?? "Unknown"}

              </span>

            </summary>

            {/* Display All Loan Fields */}

            <div className="special-details-grid">

              {Object.entries(row).map(([key, value]) => (

                <div
                  key={key}
                  className="detail-item"
                >

                  <label>
                    {formatHeading(key)}
                  </label>

                  <p>

                    {Array.isArray(value)
                      ? value.join(", ") || "-"
                      : value !== null &&
                        typeof value === "object"
                          ? JSON.stringify(value)
                          : String(value ?? "-")}

                  </p>

                </div>

              ))}

            </div>

            {/* Edit Loan */}

            <button
              className="edit-button"
              onClick={() => onEdit(row)}
            >
              Edit Loan
            </button>

          </details>

        ))}

        {/* No Records */}

        {filteredLoans.length === 0 && (

          <p className="special-empty">
            No loan records found
          </p>

        )}

      </div>

      <a
        href={gridUrl.toString()}
        className="back-grid-link"
      >
        ← Return to Loan Grid
      </a>

    </div>

  );
}

export default SpecialView;