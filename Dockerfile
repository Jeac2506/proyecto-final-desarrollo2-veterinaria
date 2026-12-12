FROM nginx:alpine

# Copiar los archivos estáticos de la aplicación al directorio raíz de Nginx
COPY index.html pacientes.html nosotros.html contacto.html /usr/share/nginx/html/
COPY css /usr/share/nginx/html/css
COPY js /usr/share/nginx/html/js

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://localhost:80/index.html || exit 1

CMD ["nginx", "-g", "daemon off;"]