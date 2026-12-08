
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import Navbar from "./Navbar.jsx";
import "./Home.css";
import { Link } from "react-router-dom";
import api from "../auth/api.js";

function Home() {
    const [communityStats, setCommunityStats] = useState(null);
    const [statsError, setStatsError] = useState(false);
    const [videoPaused, setVideoPaused] = useState(() => (
        typeof window !== "undefined"
        && typeof window.matchMedia === "function"
        && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ));
    const videoRef = useRef(null);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        if (videoPaused) {
            video.pause();
        } else {
            const playPromise = video.play();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch(() => {});
            }
        }
    }, [videoPaused]);

    useEffect(() => {
        let current = true;
        api.get("/api/community/activity/")
            .then(({ data }) => {
                const stats = data?.stats;
                const requiredStats = ["total_resources", "active_members", "completed_transactions"];
                if (!stats || !requiredStats.every((key) => Number.isInteger(stats[key]))) {
                    if (current) setStatsError(true);
                    return;
                }
                if (current) setCommunityStats(stats);
            })
            .catch(() => {
                if (current) setStatsError(true);
            });
        return () => {
            current = false;
        };
    }, []);

    function displayStat(key) {
        if (statsError) return "—";
        if (!communityStats) {
            return <span className="hero-stat-skeleton" aria-hidden="true" />;
        }
        return new Intl.NumberFormat().format(communityStats[key]);
    }

    const statAriaLabel = statsError
        ? "Community statistic unavailable"
        : communityStats
            ? undefined
            : "Loading community statistics";

    return (
        <div className="home-page">
            <Navbar />

            <main id="main-content" tabIndex={-1}>
                <section className="hero">
                    <div className="hero-content">
                        <span className="hero-badge">
                            Share more, waste less
                        </span>

                        <h1>
                            Why buy when
                            <br />
                            you can <span>borrow?</span>
                        </h1>

                        <p>
                            Find what you need from people nearby. Share more,
                            spend less, and build a stronger community.
                        </p>

                        <div className="hero-buttons">
                            <Link to="/resources" className="primary-btn">
                                Explore resources <span aria-hidden="true">→</span>
                            </Link>
                            <Link to="/signup" className="secondary-btn">
                                Start sharing
                            </Link>
                        </div>

                        <div className="hero-stats">
                            <div>
                                <strong aria-label={statAriaLabel}>{displayStat("total_resources")}</strong>
                                <span>Resources</span>
                            </div>
                            <div>
                                <strong aria-label={statAriaLabel}>{displayStat("active_members")}</strong>
                                <span>Community members</span>
                            </div>
                            <div>
                                <strong aria-label={statAriaLabel}>{displayStat("completed_transactions")}</strong>
                                <span>Completed borrowings</span>
                            </div>
                        </div>
                        {statsError && (
                            <p className="hero-stats-error" role="status">
                                Community statistics are temporarily unavailable.
                            </p>
                        )}
                    </div>

                    <div className="hero-media">
                        <video
                            ref={videoRef}
                            className="hero-video"
                            autoPlay={!videoPaused}
                            muted
                            loop
                            playsInline
                            aria-label="Neighbors sharing items in their community"
                        >
                            <source src="/videos/homepage.mp4" type="video/mp4" />
                        </video>
                        <button
                            type="button"
                            className="hero-video-toggle"
                            onClick={() => setVideoPaused((paused) => !paused)}
                            aria-pressed={videoPaused}
                            aria-label={videoPaused ? "Play background video" : "Pause background video"}
                        >
                            {videoPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                            <span>{videoPaused ? "Play" : "Pause"}</span>
                        </button>
                        <div className="media-label">
                            <span className="media-label-icon" aria-hidden="true">↗</span>
                            <span>
                                <strong>Good things grow together</strong>
                                <small>Share locally. Live sustainably.</small>
                            </span>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}

export default Home;
