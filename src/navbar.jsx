function Navbar({ setPage }) {
  return (
    <nav>
      <button onClick={() => setPage("Home")}>
        Home
      </button>

      <button onClick={() => setPage("About")}>
        About
      </button>

      <button onClick={() => setPage("Contact")}>
        Contact
      </button>

      <button onClick={() => setPage("Dashboard")}>
        Dashboard
      </button>

      <button onClick={() => setPage("Data Grid")}>
        Data Grid
      </button>
      
    </nav>

  );
  
}

export default Navbar;