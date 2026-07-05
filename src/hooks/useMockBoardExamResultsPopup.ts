// hooks/useMockBoardExamResultsPopup.ts
import { useEffect } from 'react';

interface ResultsPopupProps {
    score: number;
    passed: boolean;
    onContinue: () => void;
    weakAreas?: Array<{ subject: string; percent: number; priority: string }>;
    recommendation?: string;
}

export const useMockBoardExamResultsPopup = (props: ResultsPopupProps) => {
    const { score, passed, onContinue, weakAreas = [], recommendation = '' } = props;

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

    return {
        score,
        passed,
        onContinue,
        weakAreas,
        recommendation
    };
};