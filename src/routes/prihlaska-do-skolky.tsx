import { createFileRoute } from "@tanstack/react-router";
import { StandaloneDaycareApplication, applicationHead } from "@/components/site/StandaloneDaycareApplication";
export const Route=createFileRoute("/prihlaska-do-skolky")({head:()=>applicationHead("sk"),component:()=> <StandaloneDaycareApplication/>});
