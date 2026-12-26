/**
 * Imágenes de respaldo por categoría.
 * Prioridad real de imagen de un producto:
 *   1) imagenes[0] cargada en el producto
 *   2) imagen de marca por categoría (mapa de abajo)
 *   3) portada ilustrada por categoría (ProductThumb)
 */
import royal from '../assets/categories/royal.png';
import eukanuba from '../assets/categories/eukanuba.png';
import dogchow from '../assets/categories/dogchow.png';
import pedigree from '../assets/categories/pedigree.png';
import kongo from '../assets/categories/kongo.png';
import ganacan from '../assets/categories/ganacan.png';
import voraz from '../assets/categories/voraz.png';
import petting from '../assets/categories/petting.png';
import coop_perro from '../assets/categories/coop_perro.png';
import dogui from '../assets/categories/dogui.png';
import old_prince from '../assets/categories/old_prince.png';
import raza from '../assets/categories/raza.png';
import others from '../assets/categories/others.png';

const categoryImages = {
    'ROYAL': royal,
    'EUKANUBA': eukanuba,
    'DOGCHOW': dogchow,
    'PEDIGREE': pedigree,
    'KONGO': kongo,
    'GANACAN': ganacan,
    'VORAZ': voraz,
    'PETTING': petting,
    'COOP.PERRO': coop_perro,
    'DOGUI': dogui,
    'OLD PRINCE': old_prince,
    'RAZA': raza,
    'OTROS': others,
    'ACCESORIOS': others,
    'JUGUETES': others,
    'DEFAULT': null
};

export default categoryImages;
