import { Component } from "react";
import { Link } from "react-router-dom";

class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) {
            return (
                <main className="portal-page" role="alert">
                    <section className="panel" style={{ maxWidth: "540px", margin: "4rem auto", padding: "2rem" }}>
                        <h1>Something went wrong</h1>
                        <p>An unexpected display error occurred. Try reloading the page or returning home.</p>
                        <div className="row-actions" style={{ marginTop: "1rem", display: "flex", gap: "0.75rem" }}>
                            <button
                                className="primary-action"
                                type="button"
                                onClick={() => window.location.reload()}
                            >
                                Reload page
                            </button>
                            <Link
                                className="secondary-action"
                                to="/"
                                onClick={() => this.setState({ hasError: false })}
                            >
                                Go home
                            </Link>
                        </div>
                    </section>
                </main>
            );
        }
        return this.props.children;
    }
}

export default ErrorBoundary;
