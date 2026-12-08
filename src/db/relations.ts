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
    copies: r.many.copies({ from: r.issues.id, to: r.copies.issueId }),
    wishlistEntries: r.many.wishlistEntries({ from: r.issues.id, to: r.wishlistEntries.issueId }),
    reading: r.one.readingStatuses({ from: r.issues.id, to: r.readingStatuses.issueId })
  },
  editions: {
    issue: r.one.issues({ from: r.editions.issueId, to: r.issues.id, optional: false })
  },
  copies: {
    issue: r.one.issues({ from: r.copies.issueId, to: r.issues.id, optional: false }),
    edition: r.one.editions({ from: r.copies.editionId, to: r.editions.id })
  },
  wishlistEntries: {
    issue: r.one.issues({ from: r.wishlistEntries.issueId, to: r.issues.id, optional: false }),
    edition: r.one.editions({ from: r.wishlistEntries.editionId, to: r.editions.id })
  }
}));
