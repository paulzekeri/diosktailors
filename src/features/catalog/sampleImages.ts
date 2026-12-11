import ankaraGownImg from '../../assets/images/style_ankara_gown_1796830596399.jpg';
import senatorSuitImg from '../../assets/images/style_senator_suit_1796830592237.jpg';
import asoebiLaceImg from '../../assets/images/style_asoebi_lace_1796830593489.jpg';
import mensSuitImg from '../../assets/images/style_mens_suit_1796830592502.jpg';
import emeraldKaftanImg from '../../assets/images/style_emerald_kaftan_1796830593580.jpg';

const SAMPLE_STYLE_IMAGES: Record<string, string> = {
  'sample:ankara_gown': ankaraGownImg,
  'sample:senator_suit': senatorSuitImg,
  'sample:asoebi_lace': asoebiLaceImg,
  'sample:mens_suit': mensSuitImg,
  'sample:emerald_kaftan': emeraldKaftanImg,
};

export function resolveCatalogImage(imageUrl?: string): string | undefined {
  if (!imageUrl) return undefined;
  return SAMPLE_STYLE_IMAGES[imageUrl] ?? imageUrl;
}
