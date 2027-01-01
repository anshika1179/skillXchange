import { useState } from 'react';

const QUESTIONS = [
  {
    q: 'What is SkillXchange?',
    a: 'Students list the skills they can teach and book sessions with each other. You search by skill or by teacher, pick a slot from their availability, pay, meet in the video room, then rate the session.',
  },
  {
    q: 'How does booking and advance payment work?',
    a: 'You pick a slot and it is held for you. The booking is confirmed only when the online payment goes through. If the payment is not finished within 30 minutes the hold drops and the slot opens again.',
  },
  {
    q: 'How does the 2-5% discount work, and how long does it last?',
    a: 'You rate a session after you have attended it. Five stars gives 5% off your next booking, four gives 4%, three gives 3%, and two or one gives 2%. It stays valid for 30 days, only the best active one is used, and if you cancel the booking it was used on, it comes back.',
  },
  {
    q: 'What happens if a learner or a teacher cancels?',
    a: 'If the teacher cancels, the learner gets the full amount back. If the learner cancels a paid session, half the amount comes back. A session that has not been paid for can be cancelled at no cost, and a learner can move a confirmed session to another slot before it starts.',
  },
  {
    q: 'Can I learn and teach on the same account?',
    a: 'Yes. Every account can book sessions as a learner and list its own skills to teach. The one thing you cannot do is book your own skill.',
  },
  {
    q: 'What does SkillXchange take from a teacher?',
    a: '10% of each session, so the teacher keeps 90%. A teacher who has not been rated yet pays no commission, and their sessions are priced 20% below their base price.',
  },
];

export default function Faq() {
  const [open, setOpen] = useState(null);

  return (
    <section className="faq">
      <div className="faq__head">
        <span className="rule" />
        <h2>Frequently asked questions</h2>
      </div>

      <div className="faq__list">
        {QUESTIONS.map((item, i) => {
          const isOpen = open === i;
          return (
            <div className={`faq__row${isOpen ? ' is-open' : ''}`} key={item.q}>
              <button
                type="button"
                className="faq__ask"
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span className="faq__plus" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M7 1.5v11" />
                    <path d="M1.5 7h11" />
                  </svg>
                </span>
                <span className="faq__q">{item.q}</span>
                <span className="faq__chev" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m3.5 6 4.5 4.5L12.5 6" />
                  </svg>
                </span>
              </button>
              <div className="faq__panel" id={`faq-answer-${i}`} role="region">
                <div className="faq__inner">
                  <p>{item.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
