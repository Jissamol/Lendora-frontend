
import { Link, useLocation } from "react-router-dom";

function Navbar() {
    const { pathname } = useLocation();
    return (
        <header className="navbar">
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <div className="nav-container">
                <Link to="/" className="logo" aria-label="Lendora home">
                    <span className="logo-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>

                <nav className="nav-actions" aria-label="Primary">
                    <Link
                        to="/community"
                        className="login-btn"
                        aria-current={pathname === "/community" ? "page" : undefined}
                    >
                        Community
                    </Link>
                    <Link
                        to="/login"
                        className="login-btn"
                        aria-current={pathname === "/login" ? "page" : undefined}
                    >
                        Login
                    </Link>
                    <Link
                        to="/signup"
                        className="signup-btn"
                        aria-current={pathname === "/signup" ? "page" : undefined}
                    >
                        Get Started
                    </Link>
                </nav>
            </div>
        </header>
    );
}

export default Navbar;
