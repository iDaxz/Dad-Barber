-- Ficha de producto (Etapa 4, rediseño de Productos): frase corta, modo de uso, beneficios y composición.
-- Negocio ficticio: textos genéricos, sin marcas ni certificaciones.

alter table producto
    add column lema        text not null default '',
    add column modo_uso    text not null default '',
    add column beneficios  text not null default '',   -- separados por " · "
    add column composicion text not null default '';

update producto set
    lema = 'Fijación media, acabado mate',
    modo_uso = 'Toma una porción del tamaño de una arveja, caliéntala entre las manos y aplícala en el cabello seco o húmedo.',
    beneficios = 'Fijación media · Sin brillo · Se retira con agua',
    composicion = 'Cera de abejas, arcilla de caolín, lanolina y aceite de ricino.'
where id = 'pomada-mate';

update producto set
    lema = 'Barba suave, piel sin picazón',
    modo_uso = 'Pon tres gotas en la palma después de la ducha, masajea la barba desde la raíz y péinala.',
    beneficios = 'Suaviza la barba · Hidrata la piel · Aroma ligero',
    composicion = 'Aceite de jojoba, aceite de argán y vitamina E.'
where id = 'aceite-barba';

update producto set
    lema = 'Diente ancho y fino en una sola pieza',
    modo_uso = 'Usa el lado ancho para desenredar la barba o el cabello húmedo, y el lado fino para el peinado final.',
    beneficios = 'Sin estática · No tira del pelo · Para barba y cabello',
    composicion = 'Madera de sándalo pulida a mano.'
where id = 'peine-madera';

update producto set
    lema = 'Brillo alto para peinados hacia atrás',
    modo_uso = 'Aplícala en el cabello húmedo para más control o en seco para más brillo, y peina hacia atrás.',
    beneficios = 'Fijación media · Brillo alto · Base agua, se lava fácil',
    composicion = 'Agua, aceite de ricino, glicerina y cera emulsionante.'
where id = 'pomada-brillo';

update producto set
    lema = 'Volumen en la raíz, sin peso',
    modo_uso = 'Espolvorea un poco en la raíz con el cabello seco y despeina con los dedos.',
    beneficios = 'Da volumen · Acabado mate · Textura natural',
    composicion = 'Sílice y almidón de arroz.'
where id = 'polvo-texturizador';

update producto set
    lema = 'Limpieza diaria con aroma a cedro',
    modo_uso = 'Aplícalo en el cabello mojado, masajea un minuto y enjuaga.',
    beneficios = 'Para uso diario · No reseca · Aroma a cedro',
    composicion = 'Agua, tensioactivos suaves de coco, extracto de cedro y pantenol.'
where id = 'shampoo-diario';

update producto set
    lema = 'Forma y control para la barba larga',
    modo_uso = 'Calienta una porción pequeña entre las manos, repártela en la barba y dale forma con el peine.',
    beneficios = 'Fijación ligera · Suaviza · Controla los pelos sueltos',
    composicion = 'Manteca de karité, cera de abejas y aceite de argán.'
where id = 'balsamo-barba';

update producto set
    lema = 'Limpia la barba sin resecar la piel',
    modo_uso = 'Úsalo dos o tres veces por semana: masajea la barba mojada y enjuaga con agua tibia.',
    beneficios = 'Limpia a fondo · Cuida la piel · Prepara para el aceite',
    composicion = 'Agua, tensioactivos suaves de coco, aloe vera y aceite de jojoba.'
where id = 'shampoo-barba';

update producto set
    lema = 'Calma la piel después de la navaja',
    modo_uso = 'Aplica unas gotas en la piel aún húmeda después del afeitado. No se enjuaga.',
    beneficios = 'Sin alcohol · Calma el ardor · Hidrata',
    composicion = 'Agua, aloe vera, glicerina y extracto de manzanilla.'
where id = 'after-shave';
