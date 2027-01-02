import { MiniAnnouncement } from "@/components/site/MiniIntakeSection";
import { miniPublicReady } from "@/lib/mini-intake-preview";
import "@/components/site/home-desktop-sidebar.css";
import { createFileRoute } from "@tanstack/react-router";
import { GroupedSpacesGallery } from "@/components/site/Gallery";
import { MobileDock } from "@/components/site/MobileDock";
import { Footer } from "@/components/site/Contact";
const url="https://chvostikovo.sk/priestory-skolky/";const title="Priestory psej škôlky Chvostíkovo | Košice";const description="Spoznajte vnútorné priestory, bezpečný výbeh a čistotu psej škôlky Chvostíkovo v Košiciach.";
export const Route=createFileRoute("/priestory-skolky")({head:()=>({meta:[{title},{name:"description",content:description},{property:"og:title",content:title},{property:"og:description",content:description},{property:"og:url",content:url},{property:"og:type",content:"website"}],links:[{rel:"canonical",href:url},{rel:"alternate",hrefLang:"sk",href:"https://chvostikovo.sk/priestory-skolky/"},{rel:"alternate",hrefLang:"en",href:"https://chvostikovo.sk/en/daycare-facilities/"},{rel:"alternate",hrefLang:"x-default",href:"https://chvostikovo.sk/priestory-skolky/"}]}),component:SpacesPage});
function SpacesPage(){return <div data-home-sidebar-layout className="min-h-screen bg-background"><MobileDock desktopHome standaloneHome/><main>{miniPublicReady && <MiniAnnouncement />}<h1 data-spaces-page-heading className="section-title mx-auto px-4 pt-14 sm:pt-20 text-center text-4xl sm:text-5xl">Priestory škôlky</h1><GroupedSpacesGallery/></main><Footer staticArrivalMap/></div>}
