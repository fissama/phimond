/**
 * P04 (owner 2026-12-24): ba thần thú 5★ đứng trên bệ ở Triệu Linh Điện không đi theo người chơi; mỗi vị trao lại một
 * hậu duệ cùng tộc của mình. Mira nói thay (owner chốt cho P17) để người chơi hiểu vì sao con nhận được nhỏ hơn con đứng trên bệ.
 */
export interface Guardian {
  species: string;
  name: string;
  /** Ảnh hd2d của thần thú trên bệ. */
  art: string;
  /** Mira nói khi người chơi tới bên bệ. Thần thú đứng im: truyện P17 cần linh thú im lặng tới lần đầu cất tiếng. */
  speech: string;
  /** Mira nói lúc trao hậu duệ. */
  farewell: string;
}

const GUARDIANS: Record<string, Guardian> = {
  species_0144: {
    species: 'species_0144',
    name: 'Linh Tiên Hoa Hương',
    art: 'showcase-flower',
    speech: 'Linh Tiên Hoa Hương đấy. Nó chỉ nghiêng cánh khi thấy người chịu khó. Đứa nhỏ này là hậu duệ của nó: da cứng, lòng hiền. Gió lớn thì cứ đứng sau lưng nó.',
    farewell: 'Nó nghiêng cánh rồi kìa. Vậy là chịu bạn rồi.',
  },
  species_0151: {
    species: 'species_0151',
    name: 'Độc Hạt Vương',
    art: 'showcase-scorpion',
    speech: 'Độc Hạt Vương mà bước qua thì cả sa mạc nín thở. Dòng máu ấy còn trong đứa con này. Nó nhỏ, nhưng đừng để ai coi thường nó.',
    farewell: 'Nó hạ đuôi xuống. Ta trông ba bệ này bao năm, hiếm khi thấy lắm.',
  },
  species_0149: {
    species: 'species_0149',
    name: 'Kim Kỳ Lân',
    art: 'showcase-unicorn',
    speech: 'Kim Kỳ Lân bước không gãy một ngọn cỏ, mà cũng chẳng cúi đầu trước ai. Đứa con này mang hơi ấm của nó. Nuôi nó lớn, và đừng quên nó từ đâu tới.',
    farewell: 'Nó cúi đầu với bạn đấy. Đi đi, trước khi nó đổi ý.',
  },
};

export function guardianOf(display?: string): Guardian | undefined {
  return display ? GUARDIANS[display] : undefined;
}
