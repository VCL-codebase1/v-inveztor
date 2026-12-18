import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SiteShell } from "@/components/layout/SiteShell";

export function PlaceholderPage({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <SiteShell>
      <Container>
        <section className="flex min-h-[60vh] flex-col items-start gap-4 py-20 max-md:min-h-[50vh] max-md:py-12">
          <p className="type-eyebrow type-muted">V-Inveztor</p>
          <h1 className="text-[clamp(2rem,4vw,3.2rem)] font-medium tracking-[-0.04em]">
            {title}
          </h1>
          <p className="type-body type-muted">{body}</p>
          <Button href="/" arrow>
            Back home
          </Button>
        </section>
      </Container>
    </SiteShell>
  );
}
