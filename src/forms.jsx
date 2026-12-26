function Forms({ onAdd, onClose, editingLoan,onDelete}) {

    const handleSubmit = (e) => {

        e.preventDefault();

        const formData = new FormData(e.currentTarget);

        const newLoan = {
            loanId: formData.get("loanId").trim(),
            borrowerName: formData.get("borrowerName"),
            loanType: formData.get("loanType"),
            loanAmount: Number(formData.get("loanAmount")),
            interestRate: Number(formData.get("interestRate")),
            tenureMonths: Number(formData.get("tenureMonths")),
            applicationDate: formData.get("applicationDate"),
            approvalDate: formData.get("approvalDate") || null,
            approvedBy: formData.get("approvedBy") || null,
            status: formData.get("status"),
            branch: formData.get("branch"),
            documents: formData.getAll("documents")
        };

        if (!newLoan.loanId) {
            alert("Enter a valid Loan ID");
            return;
        }

        onAdd(newLoan);
    };

    return (

        <div className="form-overlay">

            <div className="form-container">

                <h5>
                    {editingLoan ? "Edit Loan" : "Loan Application Form"}
                </h5>

                <form onSubmit={handleSubmit}>

                    <label>Loan ID:</label>
                    <input
                        type="text"
                        name="loanId"
                        defaultValue={editingLoan?.loanId}
                        readOnly={!!editingLoan}
                        required
                    />

                    <label>Borrower Name:</label>
                    <input
                        type="text"
                        name="borrowerName"
                        defaultValue={editingLoan?.borrowerName}
                        required
                    />

                    <label>Loan Type:</label>
                    <input
                        type="text"
                        name="loanType"
                        defaultValue={editingLoan?.loanType}
                        required
                    />

                    <label>Loan Amount:</label>
                    <input
                        type="number"
                        name="loanAmount"
                        defaultValue={editingLoan?.loanAmount}
                        min="1"
                        required
                    />

                    <label>Interest Rate:</label>
                    <input
                        type="number"
                        name="interestRate"
                        step="0.01"
                        min="0"
                        defaultValue={editingLoan?.interestRate}
                        required
                    />

                    <label>Tenure (Months):</label>
                    <input
                        type="number"
                        name="tenureMonths"
                        min="1"
                        defaultValue={editingLoan?.tenureMonths}
                        required
                    />

                    <label>Application Date:</label>
                    <input
                        type="date"
                        name="applicationDate"
                        defaultValue={editingLoan?.applicationDate}
                        required
                    />

                    <label>Approval Date:</label>
                    <input
                        type="date"
                        name="approvalDate"
                        defaultValue={editingLoan?.approvalDate ?? ""}
                    />

                    <label>Approved By:</label>
                    <input
                        type="text"
                        name="approvedBy"
                        defaultValue={editingLoan?.approvedBy ?? ""}
                    />

                    <label>Status:</label>
                    <select
                        name="status"
                        defaultValue={editingLoan?.status || "Pending"}
                    >
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                    </select>

                    <label>Branch:</label>
                    <input
                        type="text"
                        name="branch"
                        defaultValue={editingLoan?.branch}
                        required
                    />

                    <label>Documents:</label>

                    <div className="document-options">

                        {[
                            "PAN",
                            "Aadhaar",
                            "Salary Slip",
                            "Bank Statement",
                            "Admission Letter",
                            "GST Certificate"
                        ].map(doc => (

                            <label key={doc}>

                                <input
                                    type="checkbox"
                                    name="documents"
                                    value={doc}
                                    defaultChecked={
                                        editingLoan?.documents.includes(doc)
                                    }
                                />

                                {doc}

                            </label>

                        ))}

                    </div>

                    <button type="submit">
                        {editingLoan ? "Update Loan" : "Save Loan"}
                    </button>

                    <button type="button" onClick={onClose}>
                        Cancel
                    </button>
                    {editingLoan && (
  <button
    type="button"
    className="delete-button"
    onClick={onDelete}
  >
    Delete Loan
  </button>
)}

                </form>

            </div>

        </div>
    );
}

export default Forms;