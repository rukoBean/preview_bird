declare module 'virtual:shijiu-catalog' {
  const data: {
    catalog: import('./practice').CatalogBird[]
    distractors: import('./core/bank').BankSpecies[]
  }
  export default data
}
