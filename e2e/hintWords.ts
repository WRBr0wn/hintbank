// The room server deals at random, so the pictures' game limits the pool to the
// countries of South America and has believable hints ready for all twelve.
// Four wrong guesses each, best first: the pictured answer comes after three have
// landed, so at least one is still a guess someone would make.
export const HINT_WORDS: Record<string, { words: [string, string, string]; wrongGuesses: string[] }> = {
  Argentina: { words: ['tango', 'steak', 'pampas'], wrongGuesses: ['Uruguay', 'Chile', 'Paraguay', 'Brazil'] },
  Bolivia: { words: ['salt flats', 'altitude', 'llamas'], wrongGuesses: ['Peru', 'Chile', 'Ecuador', 'Argentina'] },
  Brazil: { words: ['samba', 'carnival', 'biggest'], wrongGuesses: ['Argentina', 'Colombia', 'Venezuela', 'Uruguay'] },
  Chile: { words: ['skinny', 'coastline', 'desert'], wrongGuesses: ['Peru', 'Argentina', 'Ecuador', 'Bolivia'] },
  Colombia: { words: ['coffee', 'emeralds', 'cumbia'], wrongGuesses: ['Brazil', 'Venezuela', 'Ecuador', 'Peru'] },
  Ecuador: { words: ['tortoises', 'bananas', 'volcanoes'], wrongGuesses: ['Colombia', 'Peru', 'Chile', 'Bolivia'] },
  Guyana: { words: ['English', 'cricket', 'rainforest'], wrongGuesses: ['Suriname', 'Venezuela', 'Brazil', 'Colombia'] },
  Paraguay: { words: ['landlocked', 'rivers', 'yerba'], wrongGuesses: ['Bolivia', 'Uruguay', 'Argentina', 'Brazil'] },
  Peru: { words: ['ceviche', 'Inca', 'alpacas'], wrongGuesses: ['Bolivia', 'Ecuador', 'Chile', 'Colombia'] },
  Suriname: { words: ['Dutch', 'smallest', 'jungle'], wrongGuesses: ['Guyana', 'Uruguay', 'Ecuador', 'Paraguay'] },
  Uruguay: { words: ['gauchos', 'beaches', 'football'], wrongGuesses: ['Argentina', 'Brazil', 'Paraguay', 'Chile'] },
  Venezuela: { words: ['oil', 'waterfall', 'arepas'], wrongGuesses: ['Colombia', 'Guyana', 'Brazil', 'Ecuador'] },
}
