// components/MockBoardExamResultsPopup.tsx
import React from 'react';
import { useMockBoardExamResultsPopup } from '../hooks/useMockBoardExamResultsPopup';
import '../Styles/MockBoardExamResultsPopup.css';

interface ResultsPopupProps {
    score: number;
    passed: boolean;
    onContinue: () => void;
    weakAreas?: Array<{ subject: string; percent: number; priority: string }>;
    recommendation?: string;
}

export const MockBoardExamResultsPopup: React.FC<ResultsPopupProps> = (props) => {
    const { score, passed, onContinue, weakAreas, recommendation } = useMockBoardExamResultsPopup(props);

    return (
        <div className="exam-results-overlay" onClick={onContinue}>
            <div className={`exam-results-card ${passed ? 'passed' : 'failed'}`} onClick={(e) => e.stopPropagation()}>
                <div className="results-confetti-container" />
                
                {passed ? (
                    <>
                        <h2 className="results-title">Congratulations!</h2>
                        <p className="results-message">
                            You passed your Mock Board Examination!
                        </p>
                    </>
                ) : (
                    <>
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
                        Keep reviewing your clinical knowledge.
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