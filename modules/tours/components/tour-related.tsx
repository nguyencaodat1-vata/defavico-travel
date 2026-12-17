import { SplitTitle } from "@/components/site/heading";
import { Container } from "@/components/site/container";
import { relatedTours } from "@/modules/tours/lib/filters";
import { getPublishedTours, type TourDetail } from "@/modules/tours/queries/public";
import { TourCard } from "./tour-card";
import { TourGrid } from "./tour-grid";

/** Tối đa 3 hành trình cùng dòng sản phẩm hoặc chung điểm đến. */
export async function TourRelated({ tour }: { tour: TourDetail }) {
  const related = relatedTours(tour, await getPublishedTours(), 3);
  if (!related.length) return null;
  return (
    <section aria-labelledby="tour-lien-quan" className="border-t py-14 md:py-20">
      <Container>
        <h2 id="tour-lien-quan" className="mb-10 text-3xl md:text-5xl">
          <SplitTitle title={"Hành trình\ntương tự"} />
        </h2>
        <TourGrid items={related.map((item) => ({ slug: item.slug, node: <TourCard tour={item} /> }))} />
      </Container>
    </section>
  );
}
