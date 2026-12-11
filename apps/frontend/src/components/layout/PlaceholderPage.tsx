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
        <section className="placeholder">
          <p className="type-eyebrow type-muted">V-Inveztor</p>
          <h1>{title}</h1>
          <p className="type-body type-muted">{body}</p>
          <Button href="/" arrow>
            Back home
          </Button>
        </section>
      </Container>
    </SiteShell>
  );
}
