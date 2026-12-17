import { ArrowRight, BookOpen, Map, RefreshCw, Waves } from "lucide-react";
import ChapterSection from "../components/ChapterSection";
import TeamList from "../components/TeamList";
import { EXTERNAL_LINKS, PAGES, hrefFor } from "../config/navigation";
import { WHO_WE_ARE } from "../content/team";
import iadfLogo from "../assets/IADF.webp";

const IADF_URL = "https://www.grss-ieee.org/technical-committees/image-analysis-and-data-fusion/";

const WHAT_IT_IS =
  "Responsible AI in Earth Observation is the practice of designing, building and using AI systems that turn satellite, aerial and other remote sensing data into maps and decisions in a way that is transparent, fair, robust and accountable. It covers the whole lifecycle, from defining the problem and acquiring imagery to validating models across space and time, delivering map products, and watching their effects on people and the planet. This living book gathers the questions, practices and cases that help EO scientists, developers and users put these principles into practice.";

const WHY_IT_MATTERS =
  "AI-derived maps increasingly inform decisions about food, forests, disasters, cities and climate, often for places and people far from those who built the models. A model trained in one region can fail quietly in another, uncertainty can disappear between a model output and a policy brief, and imagery can reveal sensitive information about communities who never agreed to be mapped. Because these problems are hard to see in a finished map, responsibility has to be built in at every stage, so that EO products can be trusted, their limits are clear, and the people they affect are served rather than harmed.";

const ENTRIES = [
  { page: PAGES.lifecycle, icon: RefreshCw },
  { page: PAGES.principles, icon: BookOpen },
  { page: PAGES.applications, icon: Map },
  { page: PAGES.simulator, icon: Waves },
];

function EntryCard({ page, icon: Icon }) {
  return (
    <a href={hrefFor(page.id)} className="card card-interactive flex flex-col p-6">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
        <h3 className="font-serif text-2xl text-ink">{page.label}</h3>
      </div>
      <p className="mt-3 leading-relaxed text-muted">{page.tagline}</p>
      <span className="link mt-4 inline-flex items-center gap-1 text-sm font-semibold">
        Open {page.label}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </a>
  );
}

export default function Home() {
  return (
    <article className="space-y-10">
      <ChapterSection
        title="What Responsible AI in EO is"
        intro={WHAT_IT_IS}
        className="border-t-0 pt-0"
      />
      <ChapterSection title="Why it matters" intro={WHY_IT_MATTERS} />
      <ChapterSection title="How to read the book">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {ENTRIES.map((entry) => (
            <EntryCard key={entry.page.id} {...entry} />
          ))}
        </div>
      </ChapterSection>
      <ChapterSection title={WHO_WE_ARE.title} intro={WHO_WE_ARE.intro}>
        <TeamList people={WHO_WE_ARE.people} />
        <p className="mt-6 max-w-prose text-muted">
          {WHO_WE_ARE.contribute.text}{" "}
          <a
            href={EXTERNAL_LINKS.contributing}
            target="_blank"
            rel="noopener noreferrer"
            className="link"
          >
            {WHO_WE_ARE.contribute.linkLabel}
          </a>
          .
        </p>
      </ChapterSection>
      <ChapterSection title="Supported by">
        <a
          href={IADF_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <img
            src={iadfLogo}
            alt=""
            width="600"
            height="450"
            className="h-32 w-auto md:h-40"
          />
          <span className="mt-2 text-sm text-muted group-hover:text-accent">
            IEEE GRSS Image Analysis and Data Fusion
            <span className="sr-only"> (opens in a new tab)</span>
          </span>
        </a>
      </ChapterSection>
    </article>
  );
}
