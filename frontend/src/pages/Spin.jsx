import { useEffect, useState } from "react";
import { WalletCards } from "lucide-react";
import { api } from "@/api";
import { useAuth } from "@/auth";
import SpinWheel from "@/components/SpinWheel";
import CouponCard from "@/components/CouponCard";
import { ActionLink } from "@/components/Paint";
import WheelRoom from "@/components/WheelRoom";

export default function Spin() {
  const { customer, loginCustomer } = useAuth();
  const [result, setResult] = useState(null);
  useEffect(() => {
    setResult(null);
  }, [customer?.id]);
  useEffect(() => {
    if (!customer) return;
    let active = true;
    api("/auth/customer/me", { auth: true, role: "customer" })
      .then((profile) => {
        if (active && profile.has_spun !== customer.has_spun) {
          loginCustomer(localStorage.getItem("fp_customer_token"), {
            ...customer,
            ...profile,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [customer?.id, customer?.has_spun]);
  function onResult(data) {
    setResult(data);
    if (customer)
      loginCustomer(localStorage.getItem("fp_customer_token"), {
        ...customer,
        has_spun: true,
      });
  }
  return (
    <WheelRoom
      as="h1"
      start="One spin,"
      phrase="on-house"
      phraseText="on the house."
      wheel={
        <SpinWheel
          key={customer?.id || "preview"}
          onResult={onResult}
          preview={!customer}
          disabled={customer?.has_spun}
        />
      }
      after={
        result && (
          <div className="wheel-room-result paint-glass" data-glass="light">
            <h2>{result.prize_label}</h2>
            <p className="lede">
              {result.coupon?.discount ||
                "No coupon this time. Ask our team about the specials."}
            </p>
            {result.coupon && (
              <CouponCard coupon={{ ...result.coupon, source: "spin" }} />
            )}
          </div>
        )
      }
    >
      <p className="lede">
        A discount, a coffee, or a nudge to try the specials. Register and see
        where the wheel stops.
      </p>
      <p className="small-print">
        One spin per website account. Any coupon you win goes into your wallet.
      </p>
      {customer?.has_spun && !result && (
        <p className="small-print">
          You used your spin. Open your wallet to see your coupons.
        </p>
      )}
      {customer ? (
        <ActionLink to="/wallet" icon={WalletCards}>
          Your wallet
        </ActionLink>
      ) : (
        <ActionLink to="/register?next=spin">Register to spin</ActionLink>
      )}
    </WheelRoom>
  );
}
