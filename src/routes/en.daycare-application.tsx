import { createFileRoute } from "@tanstack/react-router";
import { StandaloneDaycareApplication, applicationHead } from "@/components/site/StandaloneDaycareApplication";
export const Route=createFileRoute("/en/daycare-application")({head:()=>applicationHead("en"),component:()=> <StandaloneDaycareApplication language="en"/>});
