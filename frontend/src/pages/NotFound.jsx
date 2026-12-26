import FormPage from "@/components/FormPage";
import { ActionLink, CutOut } from "@/components/Paint";
import "./not-found.css";

export default function NotFound() {
  return (
    <FormPage
      className="not-found"
      tone="moss"
      washes={["pine", "leaf"]}
      start="This page"
      phrase="not-here"
      phraseText="is not here."
      objects={
        <CutOut
          name="painted-hand"
          className="not-found-hand"
          sizes="(max-width: 860px) 96vw, 50vw"
          loading="eager"
        />
      }
      intro={<ActionLink to="/">Return to Fourth Place</ActionLink>}
    />
  );
}
