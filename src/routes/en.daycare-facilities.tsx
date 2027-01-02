import { MiniAnnouncement } from "@/components/site/MiniIntakeSection";
import { miniPublicReady } from "@/lib/mini-intake-preview";
import "@/components/site/home-desktop-sidebar.css";
import { createFileRoute } from "@tanstack/react-router";
import { GroupedSpacesGallery } from "@/components/site/Gallery";
import { MobileDock } from "@/components/site/MobileDock";
import { Footer } from "@/components/site/Contact";
const url="https://chvostikovo.sk/en/daycare-facilities/";const title="Chvostíkovo dog daycare facilities | Košice";const description="Discover our indoor spaces, secure outdoor run and hygiene at Chvostíkovo dog daycare in Košice.";
export const Route=createFileRoute("/en/daycare-facilities")({head:()=>({meta:[{title},{name:"description",content:description},{property:"og:title",content:title},{property:"og:description",content:description},{property:"og:url",content:url},{property:"og:type",content:"website"}],links:[{rel:"canonical",href:url},{rel:"alternate",hrefLang:"sk",href:"https://chvostikovo.sk/priestory-skolky/"},{rel:"alternate",hrefLang:"en",href:"https://chvostikovo.sk/en/daycare-facilities/"},{rel:"alternate",hrefLang:"x-default",href:"https://chvostikovo.sk/priestory-skolky/"}]}),component:SpacesPage});
function SpacesPage(){return <div data-home-sidebar-layout="en" className="min-h-screen bg-background"><MobileDock language="en" variant="en" desktopHome standaloneHome subpage={{heading:"Facilities",path:"/en/daycare-facilities/",languagePaths:{sk:"/priestory-skolky/",en:"/en/daycare-facilities/"},sections:[{id:"spaces",label:"Facilities"}],visit:()=>window.location.assign("/en/daycare-application/")}}/><main>{miniPublicReady && <MiniAnnouncement language="en" />}<h1 data-spaces-page-heading className="section-title mx-auto px-4 pt-14 sm:pt-20 text-center text-4xl sm:text-5xl">Daycare facilities</h1><GroupedSpacesGallery language="en"/></main><Footer language="en" staticArrivalMap/></div>}
