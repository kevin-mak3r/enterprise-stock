FROM container-registry.oracle.com/database/free@sha256:f5a1791bf5628fd1a97e07584ff5ac5537da5021c23e70f5083f48c8fcd6476e
USER root
RUN sed -i 's/yum[$]ociregion[.][$]ocidomain/yum.oracle.com/g' /etc/yum.repos.d/oracle-linux-ol9.repo && dnf -y --setopt=install_weak_deps=False --disablerepo='*' --enablerepo=ol9_baseos_latest,ol9_appstream upgrade bind-libs bind-utils curl dbus dbus-libs dhcp-client expat kernel-headers krb5-libs libblkid libbrotli libcurl libfdisk libmount libsmartcols libuuid libX11 libX11-xcb libXi libxml2 libXrender libXtst libzstd openssl openssl-libs python3 python3-libs rsyslog sqlite-libs util-linux util-linux-core vim-minimal && dnf clean all
USER oracle
