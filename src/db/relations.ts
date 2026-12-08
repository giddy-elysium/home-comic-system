import { defineRelations } from "drizzle-orm";

import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  publishers: {
    series: r.many.series({ from: r.publishers.id, to: r.series.publisherId })
  },
  series: {
    publisher: r.one.publishers({ from: r.series.publisherId, to: r.publishers.id, optional: false }),
    issues: r.many.issues({ from: r.series.id, to: r.issues.seriesId })
  },
  issues: {
    series: r.one.series({ from: r.issues.seriesId, to: r.series.id, optional: false }),
    editions: r.many.editions({ from: r.issues.id, to: r.editions.issueId }),
    status: r.one.issueStatuses({ from: r.issues.id, to: r.issueStatuses.issueId })
  },
  editions: {
    issue: r.one.issues({ from: r.editions.issueId, to: r.issues.id, optional: false })
  }
}));
