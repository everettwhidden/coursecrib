import type { Catalog } from "./display"
import { Feedback } from "./Feedback"

// bottom of explore and every course page
export const CatalogFooter = ({ catalog }: { catalog: Catalog }) => (
  <footer className="catalog-footer">
    {catalog.disclaimer && <p>{catalog.disclaimer}</p>}
    <Feedback catalog={catalog} />
  </footer>
)
