import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth.jsx";
import CouponCard from "../components/CouponCard.jsx";
import LoyaltyCard from "../components/LoyaltyCard.jsx";
import FormPage from "@/components/FormPage";
import { ActionLink, CutOut, Lettering, Wash } from "@/components/Paint";
import "./wallet.css";

export default function Wallet() {
  const { customer } = useAuth();
  const [coupons, setCoupons] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [loyalty, setLoyalty] = useState(null);

  useEffect(() => {
    if (!customer) return;
    Promise.allSettled([
      api("/wallet/coupons", { auth: true, role: "customer" }),
      api("/wallet/loyalty", { auth: true, role: "customer" }),
    ]).then(([couponsResult, loyaltyResult]) => {
      if (couponsResult.status === "fulfilled") setCoupons(couponsResult.value);
      else setErr(couponsResult.reason.message);
      if (loyaltyResult.status === "fulfilled") setLoyalty(loyaltyResult.value);
      else if (couponsResult.status === "fulfilled")
        setErr("Your stamp card could not load. Please try again later.");
      setLoading(false);
    });
  }, [customer]);

  if (!customer) {
    return (
      <FormPage
        className="wallet-signed-out"
        tone="honey"
        washes={["gold", "cream"]}
        start="Your"
        phrase="wallet"
        phraseText="wallet"
        objects={
          <>
            <CutOut
              name="cranberry-cooler"
              className="wallet-cooler"
              sizes="(max-width: 860px) 22vw, 13vw"
              loading="eager"
            />
            <CutOut
              name="double-chicken-smash"
              className="wallet-burger"
              sizes="(max-width: 860px) 70vw, 38vw"
              loading="eager"
            />
          </>
        }
        intro={
          <>
            <p className="lede">Sign in to open your paper wallet.</p>
            <ActionLink to="/register" tone="ink">
              Register
            </ActionLink>
          </>
        }
      />
    );
  }

  return (
    <section className="room wallet-page">
      <Wash color="honey" className="wallet-honey" />
      <Wash color="sage" className="wallet-sage" />
      <div className="stage">
        <h1>
          <span className="display">{customer.name}’s</span>{" "}
          <Lettering name="wallet" text="wallet" />
        </h1>
        {err && (
          <p role="alert" className="form-error">
            {err}
          </p>
        )}
        {loyalty && <LoyaltyCard card={loyalty} />}
        {loading && (
          <p role="status" className="lede">
            Opening your wallet…
          </p>
        )}
        {!loading && !coupons.length && (
          <p className="lede">
            Empty for now. Spin the wheel or wait for a birthday.
          </p>
        )}
        {coupons.length > 0 && (
          <div className="wallet-coupons">
            {coupons.map((coupon) => (
              <CouponCard key={coupon.id} coupon={coupon} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
