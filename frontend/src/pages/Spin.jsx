import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Gift } from "lucide-react";
import { api } from "@/api";
import { useAuth } from "@/auth";
import SpinWheel from "@/components/SpinWheel";
import CouponCard from "@/components/CouponCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Spin() {
  const { customer, loginCustomer } = useAuth();
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!customer) return;
    api("/auth/customer/me", { auth: true, role: "customer" })
      .then((profile) => {
        if (profile.has_spun !== customer.has_spun) {
          loginCustomer(localStorage.getItem("fp_customer_token"), {
            ...customer,
            ...profile,
          });
        }
      })
      .catch(() => {});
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
    <div className="page-width py-12 md:py-20">
      <section className="spin-room grid items-center gap-10 rounded-2xl p-6 md:grid-cols-2 md:p-12">
        <div>
          <Gift size={32} className="mb-6 text-brand-lime" aria-hidden="true" />
          <h1 className="text-5xl md:text-6xl">
            One spin,
            <br />
            on the house.
          </h1>
          <p className="mt-6 max-w-md text-lg text-white/85">
            A discount, a coffee, or a nudge to try the specials. Register and
            see where the wheel stops.
          </p>
          <p className="mt-4 text-sm text-white/70">
            One spin per website account. Any coupon you win goes into your
            wallet.
          </p>
          {!customer ? (
            <Button
              asChild
              className="mt-8 bg-brand-lime text-brand-forest hover:bg-white"
            >
              <Link to="/register?next=spin">
                Register to spin <ArrowUpRight />
              </Link>
            </Button>
          ) : (
            <Button
              asChild
              variant="outline"
              className="mt-8 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link to="/wallet">
                Your wallet <ArrowUpRight />
              </Link>
            </Button>
          )}
        </div>
        <div className="spin-board rounded-2xl p-5 md:p-8">
          <SpinWheel
            onResult={onResult}
            preview={!customer}
            disabled={customer?.has_spun}
          />
        </div>
      </section>
      {customer?.has_spun && !result && (
        <p className="mt-8 text-center text-muted-foreground">
          You used your spin. Open your wallet to see your coupons.
        </p>
      )}
      {result && (
        <Card className="mx-auto mt-10 max-w-md">
          <CardContent className="pt-6">
            <h2 className="text-3xl">{result.prize_label}</h2>
            <p className="mt-3 text-muted-foreground">
              {result.coupon?.discount ||
                "No coupon this time. Ask our team about the specials."}
            </p>
            {result.coupon && (
              <div className="mt-6">
                <CouponCard coupon={{ ...result.coupon, source: "spin" }} />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
