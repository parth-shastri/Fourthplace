import "./wallet-cards.css";

export default function LoyaltyCard({ card }) {
  const rewardText = card.reward || "a reward at the counter";
  const remaining = card.goal - card.stamps;

  return (
    <article className="stamp-card">
      <div className="stamp-card-heading">
        <div>
          <p>Fourth Place regulars</p>
          <h2>Your stamp card</h2>
        </div>
        <p className="stamp-card-count numeric">
          {card.stamps}/{card.goal}
        </p>
      </div>
      <div
        className="stamps"
        role="img"
        aria-label={`${card.stamps} of ${card.goal} loyalty stamps collected`}
      >
        {Array.from({ length: card.goal }, (_, index) => (
          <span key={index} data-stamped={index < card.stamps}>
            {index < card.stamps && (
              <img src="/assets/fourthplace-mark.svg" alt="" />
            )}
          </span>
        ))}
      </div>
      <p className="lede">
        {remaining <= 0
          ? `Reward unlocked: ${rewardText}`
          : `${remaining} more visit${remaining === 1 ? "" : "s"} to unlock ${rewardText}.`}
      </p>
    </article>
  );
}
