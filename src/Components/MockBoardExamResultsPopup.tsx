import React, { useEffect } from 'react';
import '../Styles/MockBoardExamResultsPopup.css';

interface ResultsPopupProps {
    score: number;
    passed: boolean;
    onContinue: () => void;
    weakAreas?: Array<{ subject: string; percent: number; priority: string }>;
    recommendation?: string;
}

export const MockBoardExamResultsPopup: React.FC<ResultsPopupProps> = ({ 
    score, 
    passed, 
    onContinue,
    weakAreas = [],
    recommendation = ''
}) => {
    // Prevent body scroll when popup is open
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, []);

    // Allow Escape key to close
    useEffect(() => {
        const handleKeyPress = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onContinue();
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [onContinue]);

    // Confetti effect for passing
    useEffect(() => {
        if (passed) {
            // Simple confetti animation using CSS
            const container = document.querySelector('.results-confetti-container');
            if (container) {
                for (let i = 0; i < 50; i++) {
                    const confetti = document.createElement('div');
                    confetti.className = 'confetti-piece';
                    confetti.style.left = Math.random() * 100 + '%';
                    confetti.style.animationDelay = Math.random() * 2 + 's';
                    confetti.style.animationDuration = (Math.random() * 2 + 1) + 's';
                    confetti.style.backgroundColor = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff6bff'][Math.floor(Math.random() * 5)];
                    container.appendChild(confetti);
                }
            }
        }
    }, [passed]);

    return (
        <div className="exam-results-overlay" onClick={onContinue}>
            <div className={`exam-results-card ${passed ? 'passed' : 'failed'}`} onClick={(e) => e.stopPropagation()}>
                {/* Confetti container */}
                <div className="results-confetti-container" />
                
                {passed ? (
                    <>
                        <div className="results-celebration">🎉</div>
                        <h2 className="results-title">Congratulations!</h2>
                        <p className="results-message">
                            You passed your Mock Board Examination!
                        </p>
                    </>
                ) : (
                    <>
                        <div className="results-encouragement">💙</div>
                        <h2 className="results-title">Don't Be Discouraged</h2>
                        <p className="results-message">
                            Keep studying! Review your weak areas and try again after strengthening those concepts.
                        </p>
                    </>
                )}
                
                <div className="results-score-box">
                    <span className="results-score-label">Score</span>
                    <span className={`results-score-value ${passed ? 'passed' : 'failed'}`}>
                        {score}%
                    </span>
                </div>

                {!passed && weakAreas.length > 0 && (
                    <div className="results-weak-areas">
                        <h4>Areas to Focus On:</h4>
                        <ul>
                            {weakAreas.slice(0, 3).map((area, index) => (
                                <li key={index}>
                                    <strong>{area.subject}</strong>
                                    <span className="weak-percent">{area.percent}% of mistakes</span>
                                    <span className={`priority-badge ${area.priority}`}>
                                        {area.priority === 'critical' ? 'HIGH PRIORITY' : 
                                         area.priority === 'medium' ? 'MEDIUM' : 'LOW'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        {recommendation && (
                            <p className="recommendation-text">{recommendation}</p>
                        )}
                    </div>
                )}

                {passed && (
                    <p className="results-tip">
                        Keep reviewing your clinical knowledge to maintain your edge.
                    </p>
                )}
                
                <button 
                    className="results-continue-btn" 
                    onClick={onContinue}
                    autoFocus
                >
                    Continue
                </button>
            </div>
        </div>
    );
};