import { Link } from 'react-router-dom';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState } from '../components/ui';

interface ModulePlaceholderPageProps {
  title: string;
  description: string;
}

export function ModulePlaceholderPage({ title, description }: ModulePlaceholderPageProps) {
  return (
    <Card>
      <CardHeader
        title={title}
        subtitle={description}
        action={<Badge tone="neutral">Planned · Post-Phase 1</Badge>}
      />
      <CardBody>
        <EmptyState
          title={`${title} is not yet active in Phase 1`}
          description="Phase 1 focuses exclusively on the Orqestra application foundation, design system, FastAPI backend, PostgreSQL, and Redis infrastructure. This module will be implemented in an upcoming phase."
        />
        <div className="flex justify-center mt-2">
          <Link to="/">
            <Button variant="secondary" size="sm">
              Return to Overview
            </Button>
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}
