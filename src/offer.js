/* Preço do vazio do tarifário Carregar em Casa — fonte única para a interface e para o custo por modelo.
   Valor de goldenergy.pt/mobilidade-eletrica/carregar-em-casa (17-11-2026), validado (0,0889 €/kWh + IVA = 0,1093 €/kWh).
   Se o preço mudar: alterar aqui e voltar a publicar. */
export const PRICE = {
  precoNum: 0.0889,   /* €/kWh no vazio, sem IVA */
  iva: 0.23,
  consumo100: 15,     /* kWh aos 100 km, consumo médio assumido para «Gaste apenas…» */
};
/* Arredondado a 4 casas (0,1093 €/kWh): é o valor mostrado no site, e as contas do custo têm de bater certo com ele */
export const priceWithVat = () => Math.round(PRICE.precoNum * (1 + PRICE.iva) * 10000) / 10000;
