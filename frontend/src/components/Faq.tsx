// FAQ button shown at the top of every signed-in page. Edit QUESTIONS to change the content.
import { useRef } from "react";

const QUESTIONS: { question: string; answer: string }[] = [
  {
    question: "What is CrossLearn?",
    answer: "A skill exchange for students. You teach what you know and learn from others: teach an hour, learn an hour.",
  },
  {
    question: "Who can sign in?",
    answer: "Anyone with a university account. Use the Microsoft sign-in button on the login page.",
  },
  {
    question: "How do credits work?",
    answer: "One hour taught earns one credit, and one hour learned uses one credit. Every new user starts with 2 credits.",
  },
  {
    question: "How do I book a session?",
    answer: "Open Explore skills, search for a skill or a person, pick a date and select Request a session. You need at least 1 credit. Then contact the teacher using their listed email address or phone number to agree on a time and place.",
  },
  {
    question: "How do I offer to teach?",
    answer: "Open My profile, list the skills you can teach (separated by commas) and save. Other students can then find you in Explore skills.",
  },
  {
    question: "When do credits move?",
    answer: "On or after the session date, both the teacher and the student confirm on their Dashboard that it took place. Credits move once both have confirmed.",
  },
  {
    question: "What if a session didn't happen?",
    answer: "Select Report an issue on your Dashboard instead of confirming. No credits move for that session.",
  },
  {
    question: "How do I rate a session?",
    answer: "After a session is completed, the student can rate the teacher from the Dashboard.",
  },
  {
    question: "Can I buy more credits?",
    answer: "Yes, when payments are enabled. Open Credit history, choose the number of hours (up to 20 at a time) and select Buy credits. Payment is handled by Stripe.",
  },
  {
    question: "Who can see my contact details?",
    answer: "Other signed-in students can see your name, university email and phone number so they can arrange sessions with you.",
  },
];

export default function Faq() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <div className="faq">
      <button className="faq-toggle" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
        FAQ
      </button>
      {/* A click that lands on the dialog itself (not its contents) is a click outside the box */}
      <dialog className="faq-popup" ref={dialog} aria-labelledby="faq-title" onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="faq-body">
          <div className="row between">
            <h2 id="faq-title">Frequently Asked Questions</h2>
            <button className="faq-close" onClick={close} aria-label="Close FAQ">×</button>
          </div>
          {QUESTIONS.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p className="muted">{answer}</p>
            </details>
          ))}
        </div>
      </dialog>
    </div>
  );
}
