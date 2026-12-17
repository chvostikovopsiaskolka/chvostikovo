import { createFileRoute } from "@tanstack/react-router";
import { PuppyDaycarePage, puppyPageHead } from "./psia-skolka-pre-steniatka";

export const Route = createFileRoute("/en/puppy-daycare-kosice")({
  head: () => puppyPageHead("en"),
  component: () => <PuppyDaycarePage language="en" />,
});
