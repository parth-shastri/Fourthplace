import "./wallet-cards.css";

export default function CouponCard({ coupon }) {
  return (
    <article className="coupon">
      <div className="coupon-text">
        <h3>{coupon.label}</h3>
        <p>{coupon.discount}</p>
        <p className="coupon-source">{coupon.source}</p>
      </div>
      <div className="coupon-stub">
        <p className="coupon-code">{coupon.code}</p>
        {coupon.expires_at && (
          <p>Until {new Date(coupon.expires_at).toLocaleDateString()}</p>
        )}
      </div>
    </article>
  );
}
