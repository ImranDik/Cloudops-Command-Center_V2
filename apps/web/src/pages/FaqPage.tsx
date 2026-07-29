import {
  useMemo,
  useState,
} from "react";

import HelpAssistantPage from "./HelpAssistantPage";

import "./FaqPage.css";

type FaqProduct = "cloudops" | "gameops";

type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

type FaqGroup = {
  title: string;
  description: string;
  items: FaqItem[];
};

const cloudOpsFaqGroups: FaqGroup[] = [
  {
    title: "Getting started",
    description: "Access and operate the deployed CloudOps services.",
    items: [
      {
        id: "cloudops-start",
        question: "How do I open CloudOps Command Center?",
        answer:
          "Open the CloudFront URL produced by the frontend CloudFormation stack, then sign in. The dashboard calls the Flask API through the same CloudFront address under /api/.",
      },
      {
        id: "cloudops-addresses",
        question: "Which deployed addresses does CloudOps use?",
        answer:
          "The dashboard uses the frontend stack's CloudFront URL. API requests use the same origin under /api/, and Jumper 3D is published under /game/.",
      },
      {
        id: "cloudops-folders",
        question: "Where are the editable CloudOps files?",
        answer:
          "Frontend files are in apps\\web, backend files are in apps\\api, and AWS templates are in infrastructure. Push changes to the connected GitHub branch so CodePipeline can build and deploy them.",
      },
    ],
  },
  {
    title: "Accounts and security",
    description: "Understand users, passwords, and access.",
    items: [
      {
        id: "cloudops-users",
        question: "Do newly created users remain after a deployment?",
        answer:
          "Yes. Users are stored in the PostgreSQL RDS database and remain after browser refreshes, ECS task replacements, and application deployments.",
      },
      {
        id: "cloudops-passwords",
        question: "What password requirements are enforced?",
        answer:
          "Passwords must be at least 15 characters, cannot be common passwords, cannot closely match account details, and may be up to 128 characters. Long passphrases are recommended.",
      },
      {
        id: "cloudops-login",
        question: "Why was I returned to the login page?",
        answer:
          "The saved session may be missing, expired, or from an older session format. Sign in again and check the backend ECS service if authentication repeatedly fails.",
      },
    ],
  },
  {
    title: "Troubleshooting",
    description: "Resolve common deployment and service problems.",
    items: [
      {
        id: "cloudops-api",
        question: "What should I do when the dashboard cannot reach the API?",
        answer:
          "Check the BackendDeploy stage, the ECS service and tasks, the target group's health, and the backend CloudWatch log group. Also confirm that CloudFront still has the /api/* behavior pointing to the application load balancer.",
      },
      {
        id: "cloudops-restart",
        question: "How do code changes reach the deployment?",
        answer:
          "Commit and push the change to the pipeline's source branch. The frontend build publishes to S3 and invalidates CloudFront; the backend build creates a container image, runs migrations, and updates ECS.",
      },
      {
        id: "cloudops-logs",
        question: "Where can I see deployment and application errors?",
        answer:
          "Open CodePipeline for stage failures, CodeBuild for build output, ECS for task and service events, and CloudWatch Logs for Flask application or migration errors.",
      },
    ],
  },
];

const gameOpsFaqGroups: FaqGroup[] = [
  {
    title: "Playing Jumper 3D",
    description: "Launch and troubleshoot the deployed browser game.",
    items: [
      {
        id: "gameops-play",
        question: "How do I launch Jumper 3D?",
        answer:
          "Open GameOps, choose Game Launcher, and select Play Game. The published build loads from /game/ on the same CloudFront distribution.",
      },
      {
        id: "gameops-blank",
        question: "What should I do if the game does not load?",
        answer:
          "Use Check Game on the launcher page. If the manifest is missing, publish the game build with infrastructure\\scripts\\publish-jumper-game.ps1 and invalidate /game/* in CloudFront.",
      },
      {
        id: "gameops-progress",
        question: "Does closing the browser remove my GameOps data?",
        answer:
          "No. Player analytics stored through the authenticated CloudOps API use the PostgreSQL RDS database and remain after browser sessions and ECS deployments.",
      },
    ],
  },
  {
    title: "Analytics and leaderboards",
    description: "Scores, levels, courses, and rankings.",
    items: [
      {
        id: "gameops-analytics",
        question: "What information appears on the Analytics page?",
        answer:
          "Analytics shows the logged-in player's actual last completed course name, best completion time, highest score, coin balance, completed courses, number-one resets, and current leaderboard rank.",
      },
      {
        id: "gameops-result",
        question: "How are completed-course results saved?",
        answer:
          "The published Jumper 3D build reports its real completion screen values to the authenticated CloudOps API. The course name, time, final score, and earned coins are saved once using a unique run identifier.",
      },
      {
        id: "gameops-ranking",
        question: "Why can my leaderboard rank change?",
        answer:
          "Players are ranked by coin balance. Earned coins move you up the ladder; when you reach number one, your ladder balance resets to zero and you return to the bottom to start the next climb.",
      },
    ],
  },
  {
    title: "GameOps tools",
    description: "Use the operational and community pages.",
    items: [
      {
        id: "gameops-servers",
        question: "What is Server Manager for?",
        answer:
          "Server Manager presents the operational status and controls associated with Jumper 3D services. Use the AWS console for the underlying ECS service, task, and load-balancer health.",
      },
      {
        id: "gameops-reports",
        question: "Where are player issues reviewed?",
        answer:
          "Use Player Reports for moderation-related player cases and Incidents / Tickets for broader CloudOps operational problems.",
      },
      {
        id: "gameops-conduct",
        question: "Where can I find the game rules and moderation policy?",
        answer:
          "Open Code of Conduct to view the overview, game rules, moderator policies, enforcement matrix, appeals process, and version history.",
      },
    ],
  },
];

type FaqPageProps = {
  product: FaqProduct;
  title?: string;
  description?: string;
  assistantContext?: string;
};

export default function FaqPage({
  product,
  title,
  description,
  assistantContext,
}: FaqPageProps) {
  const [query, setQuery] = useState("");
  const [openItem, setOpenItem] = useState<string | null>(null);

  const isCloudOps = product === "cloudops";
  const groups = isCloudOps
    ? cloudOpsFaqGroups
    : gameOpsFaqGroups;

  const normalizedQuery = query.trim().toLowerCase();

  const filteredGroups = useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) =>
            `${item.question} ${item.answer}`
              .toLowerCase()
              .includes(normalizedQuery),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [groups, normalizedQuery],
  );

  const resultCount = filteredGroups.reduce(
    (total, group) => total + group.items.length,
    0,
  );

  return (
    <div className="faq-page">
      <section className="faq-hero">
        <div>
          <span className="faq-eyebrow">
            {isCloudOps ? "CloudOps support" : "GameOps support"}
          </span>

          <h1>
            {title || (isCloudOps ? "CloudOps FAQ" : "GameOps FAQ")}
          </h1>

          <p>
            {description ||
              (isCloudOps
                ? "Find answers about deployment, accounts, project files, services, and common CloudOps issues."
                : "Find answers about Jumper 3D, analytics, saved progress, rankings, and GameOps tools.")}
          </p>
        </div>

        <div className="faq-hero-badge" aria-hidden="true">
          <strong>{resultCount}</strong>
          <span>{query ? "matching answers" : "help topics"}</span>
        </div>
      </section>

      <label className="faq-search">
        <span>Search frequently asked questions</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={
            isCloudOps
              ? "Search deployment, API, users, files..."
              : "Search game, analytics, scores, reports..."
          }
        />
      </label>

      {filteredGroups.length > 0 ? (
        <div className="faq-group-grid">
          {filteredGroups.map((group) => (
            <section
              className="faq-group"
              key={group.title}
            >
              <div className="faq-group-heading">
                <h2>{group.title}</h2>
                <p>{group.description}</p>
              </div>

              <div className="faq-list">
                {group.items.map((item) => {
                  const isOpen = openItem === item.id;

                  return (
                    <article
                      className={`faq-item${isOpen ? " faq-item-open" : ""}`}
                      key={item.id}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenItem(isOpen ? null : item.id)
                        }
                        aria-expanded={isOpen}
                        aria-controls={`${item.id}-answer`}
                      >
                        <span>{item.question}</span>
                        <span
                          className="faq-toggle"
                          aria-hidden="true"
                        >
                          {isOpen ? "−" : "+"}
                        </span>
                      </button>

                      {isOpen && (
                        <div
                          className="faq-answer"
                          id={`${item.id}-answer`}
                        >
                          <p>{item.answer}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="faq-empty">
          <h2>No matching questions</h2>
          <p>Try a shorter search or a different keyword.</p>
          <button
            type="button"
            onClick={() => setQuery("")}
          >
            Clear search
          </button>
        </section>
      )}

      <section className="faq-assistant-section">
        <div className="faq-assistant-heading">
          <span>Need a more specific answer?</span>
          <h2>Ask CloudOps Guide</h2>
          <p>
            Continue with the same secure help assistant using the context
            from this support page.
          </p>
        </div>

        <HelpAssistantPage
          embedded
          contextLabel={
            assistantContext ||
            (isCloudOps ? "CloudOps FAQ" : "GameOps FAQ")
          }
        />
      </section>
    </div>
  );
}
