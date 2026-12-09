import img16 from '../assets/reference/image__16__62638775.png';
import img17 from '../assets/reference/image__17__58576d5d.png';
import img18 from '../assets/reference/image__18__509c60d5.png';
import img19 from '../assets/reference/image__19__2faf3f6e.png';
import img20 from '../assets/reference/image__20__5e1b1111.png';
import img21 from '../assets/reference/image__21__efca05d6.png';
import img22 from '../assets/reference/image__22__4b0d2488.png';
import img23 from '../assets/reference/image__23__67c55ca2.png';
import img24 from '../assets/reference/image__24__342ef3ef.png';
import img25 from '../assets/reference/image__25__52d52373.png';
import img26 from '../assets/reference/image__26__5a01510f.png';
import { CameraPresetId, LightingMode } from '../scene/presets';
import { FacadeTheme } from '../scene/textures';

export interface ReferenceViewItem {
  id: string;
  src: string;
  title: string;
  presetId: CameraPresetId;
  lightingMode?: LightingMode;
  facadeTheme?: FacadeTheme;
}

export const REFERENCE_VIEWS: ReferenceViewItem[] = [
  {
    id: 'ref-01',
    src: img16,
    title: 'Toàn cảnh mặt tiền chiều tối & Cầu Sóng Đỏ',
    presetId: 'overview',
    lightingMode: 'golden',
    facadeTheme: 'tet',
  },
  {
    id: 'ref-02',
    src: img17,
    title: 'Chính diện mặt tiền Upbeat Malliday Ocean City',
    presetId: 'front',
    lightingMode: 'day',
    facadeTheme: 'upbeat',
  },
  {
    id: 'ref-03',
    src: img18,
    title: 'Toàn cảnh góc chéo ban ngày & đại lộ',
    presetId: 'overview',
    lightingMode: 'day',
    facadeTheme: 'upbeat',
  },
  {
    id: 'ref-04',
    src: img19,
    title: 'Quảng trường trung tâm & mặt tiền lễ hội',
    presetId: 'front',
    lightingMode: 'day',
    facadeTheme: 'tet',
  },
  {
    id: 'ref-05',
    src: img26,
    title: 'Toàn cảnh mặt sau VinPalace & Vườn Châu Âu',
    presetId: 'vinpalace',
    lightingMode: 'day',
  },
  {
    id: 'ref-06',
    src: img20,
    title: 'Góc nhìn từ trên cao toàn bộ mặt bằng khu',
    presetId: 'topdown',
    lightingMode: 'day',
  },
  {
    id: 'ref-07',
    src: img21,
    title: 'Góc Cánh Tây, Cầu Sóng Đỏ & màn hình LED',
    presetId: 'bridge',
    lightingMode: 'day',
  },
  {
    id: 'ref-08',
    src: img22,
    title: 'Vườn Châu Âu đối xứng & dãy shophouse sau',
    presetId: 'vinpalace',
    lightingMode: 'day',
  },
  {
    id: 'ref-09',
    src: img23,
    title: 'Góc Cánh Đông-Bắc mặt sau & khu biệt thự Pháp',
    presetId: 'east',
    lightingMode: 'day',
  },
  {
    id: 'ref-10',
    src: img24,
    title: 'Mặt Cánh Đông, biển LED 3 mặt & dãy cột đèn màu',
    presetId: 'east',
    lightingMode: 'day',
  },
  {
    id: 'ref-11',
    src: img25,
    title: 'Cận cảnh sảnh VinPalace 6 cột kính vàng & 2 chòi mái vòm',
    presetId: 'vinpalace',
    lightingMode: 'day',
  },
];
